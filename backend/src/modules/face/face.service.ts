import fs from 'fs';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { Role } from '../../domain/enums';
import { AuthUser } from '../../middleware/auth';
import { AppError } from '../../utils/AppError';
import { toPublicUser } from '../../utils/userSerializer';
import {
  averageEmbeddings,
  cosineSimilarity,
  embedImageFile,
  faceEngineConfigured,
  loadTemplate,
  saveTemplate,
} from '../../integrations/faceEngineClient';
import { stampAttendancePhoto } from './gpsStamp';
import { deleteEnrollmentFiles, saveEnrollmentPhoto, saveTrackPhoto } from './faceStorage';

export type FaceRegisterResult = {
  user: ReturnType<typeof toPublicUser>;
  photoPath: string;
  faceRecognitionEnabled: boolean;
};

/** A manager, regional admin, or admin may capture for one of their employees. */
export async function assertCanCaptureFor(actor: AuthUser, targetId: number): Promise<void> {
  if (targetId === actor.id) return;
  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target || !target.isActive) {
    throw new AppError('User not found', 404);
  }
  if (actor.role === Role.ADMIN) return;
  if (actor.role === Role.MANAGER && target.managerId === actor.id) return;
  if (actor.role === Role.REGION_ADMIN && actor.regionId && target.regionId === actor.regionId) {
    return;
  }
  throw new AppError('Forbidden: cannot capture for this employee', 403);
}

function removeTemp(filePath: string | undefined): void {
  if (!filePath) return;
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}

/** SmartSWM enrollment: hr/faces/{id}.jpg, {id}_1.jpg, {id}_2.jpg. */
export async function registerFaceEnrollment(
  userId: number,
  files: { image0?: Express.Multer.File; image1?: Express.Multer.File; image2?: Express.Multer.File },
): Promise<FaceRegisterResult> {
  if (!files.image0 || !files.image1 || !files.image2) {
    throw new AppError('Exactly 3 photos required: image0, image1, image2', 400);
  }
  const webPath = saveEnrollmentPhoto(userId, files.image0, 0);
  saveEnrollmentPhoto(userId, files.image1, 1);
  saveEnrollmentPhoto(userId, files.image2, 2);

  let faceTemplateId: string | null = null;
  if (faceEngineConfigured()) {
    const paths = [files.image0.path, files.image1.path, files.image2.path];
    const embeddings = await Promise.all(paths.map((p) => embedImageFile(p, 'enroll')));
    const merged = averageEmbeddings(embeddings);
    faceTemplateId = saveTemplate(userId, merged);
  } else if (env.FACE_RECOGNITION_ENABLED) {
    throw new AppError(
      'FACE_RECOGNITION_ENABLED is true but FACE_SERVICE_URL / FACE_SERVICE_API_KEY is missing',
      503,
    );
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      faceRegistered: true,
      faceRegisteredAt: new Date(),
      facePhotoPath: webPath,
      faceTemplateId,
    },
  });

  return {
    user: toPublicUser(user),
    photoPath: webPath,
    faceRecognitionEnabled: env.FACE_RECOGNITION_ENABLED,
  };
}

export async function getFaceStatus(userId: number) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError('User not found', 404);
  return {
    faceRegistered: user.faceRegistered,
    faceRegisteredAt: user.faceRegisteredAt,
    facePhotoPath: user.facePhotoPath,
    faceRecognitionEnabled: env.FACE_RECOGNITION_ENABLED,
  };
}

export type AttendanceFaceFiles = {
  image0?: Express.Multer.File;
  image1?: Express.Multer.File;
  image2?: Express.Multer.File;
};

/**
 * One attendance photo is matched, stamped with GPS on the bottom,
 * and saved under hr/faces/tracks/yyyy-MM-dd.
 */
export async function matchAttendancePhotos(
  userId: number,
  files: AttendanceFaceFiles | undefined,
  slot: 'check-in' | 'check-out',
  location?: { latitude?: number | null; longitude?: number | null },
): Promise<{ photoPath: string | null; score: number | null }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError('User not found', 404);
  if (!user.faceRegistered) {
    throw new AppError('Register your face before marking attendance', 400);
  }

  const shots = [files?.image0, files?.image1, files?.image2];
  const present = shots.filter((file): file is Express.Multer.File => Boolean(file?.path));

  if (!faceEngineConfigured()) {
    if (env.FACE_RECOGNITION_ENABLED) {
      throw new AppError(
        'FACE_RECOGNITION_ENABLED is true but FACE_SERVICE_URL / FACE_SERVICE_API_KEY is missing',
        503,
      );
    }
    const photoPath = present[0] ? await saveStampedTrack(userId, present[0], slot, location) : null;
    present.slice(1).forEach((file) => removeTemp(file.path));
    return { photoPath, score: null };
  }

  if (present.length !== 3) {
    throw new AppError('Exactly 3 photos required: image0, image1, image2', 400);
  }

  const template = loadTemplate(userId);
  if (!template?.embedding?.length) {
    throw new AppError('No face template for this user. Register face first.', 400);
  }

  const found: { file: Express.Multer.File; embedding: number[] }[] = [];
  for (const file of present) {
    try {
      found.push({ file, embedding: await embedImageFile(file.path, 'attendance') });
    } catch {
      // A burst frame can be empty. Keep the frames that contain a face.
    }
  }
  if (found.length === 0) {
    throw new AppError(
      'No face detected. Hold the phone steady in front of the face and try again.',
      400,
    );
  }

  let best = found[0];
  let bestScore = cosineSimilarity(template.embedding, found[0].embedding);
  for (const item of found.slice(1)) {
    const itemScore = cosineSimilarity(template.embedding, item.embedding);
    if (itemScore > bestScore) {
      best = item;
      bestScore = itemScore;
    }
  }

  const live = averageEmbeddings(found.map((item) => item.embedding));
  const score = cosineSimilarity(template.embedding, live);
  const matched = score >= env.FACE_MATCH_THRESHOLD;
  if (!matched) {
    const percent = Math.round(score * 100);
    throw new AppError(`Face did not match the enrolled photo (${percent}%)`, 401);
  }

  const leftovers = present.filter((file) => file !== best.file).map((file) => file.path);
  const photoPath = await saveStampedTrack(userId, best.file, slot, location);
  leftovers.forEach((filePath) => removeTemp(filePath));

  return {
    photoPath,
    score: Math.round(score * 10000) / 10000,
  };
}

export async function verifyFaceLive(userId: number, imagePath: string) {
  if (!faceEngineConfigured()) {
    throw new AppError('Face verify engine not enabled on this server yet', 501);
  }
  const template = loadTemplate(userId);
  if (!template?.embedding?.length) {
    throw new AppError('No face template for this user. Register face first.', 400);
  }
  const live = await embedImageFile(imagePath, 'attendance');
  const score = cosineSimilarity(template.embedding, live);
  const matched = score >= env.FACE_MATCH_THRESHOLD;
  return {
    matched,
    score: Math.round(score * 10000) / 10000,
    threshold: env.FACE_MATCH_THRESHOLD,
  };
}

async function saveStampedTrack(
  userId: number,
  file: Express.Multer.File,
  slot: 'check-in' | 'check-out',
  location?: { latitude?: number | null; longitude?: number | null },
): Promise<string> {
  const action = slot === 'check-in' ? 'Check-in' : 'Check-out';
  let jpeg: Buffer;
  try {
    jpeg = await stampAttendancePhoto(file.path, {
      latitude: location?.latitude,
      longitude: location?.longitude,
      action,
    });
  } catch {
    jpeg = fs.readFileSync(file.path);
  }
  const webPath = saveTrackPhoto(userId, jpeg);
  removeTemp(file.path);
  return webPath;
}

export async function deleteFaceEnrollment(userId: number): Promise<void> {
  deleteEnrollmentFiles(userId);
  await prisma.user.update({
    where: { id: userId },
    data: {
      faceRegistered: false,
      faceRegisteredAt: null,
      facePhotoPath: null,
      faceTemplateId: null,
    },
  });
}