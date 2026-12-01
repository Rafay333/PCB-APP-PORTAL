import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

const facesRoot = path.join(env.UPLOAD_ROOT, 'hr', 'faces', '_tmp');
if (!fs.existsSync(facesRoot)) {
  fs.mkdirSync(facesRoot, { recursive: true });
}

function ensureUserDir(userId: string | number): string {
  const dir = path.join(facesRoot, String(userId));
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const userId = req.user?.id;
    if (!userId) {
      cb(new AppError('Unauthorized', 401), '');
      return;
    }
    cb(null, ensureUserDir(userId));
  },
  filename: (_req, file, cb) => {
    const base = file.fieldname === 'image0' || file.fieldname === 'image1' || file.fieldname === 'image2'
      ? file.fieldname
      : 'image';
    cb(null, `${base}-${Date.now()}.jpg`);
  },
});

function fileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
): void {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (!allowed.includes(file.mimetype)) {
    cb(new AppError('Only JPEG, PNG, and WebP images are allowed', 400));
    return;
  }
  cb(null, true);
}

export const faceEnrollmentUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 6 * 1024 * 1024 },
});