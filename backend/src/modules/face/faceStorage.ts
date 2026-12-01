import fs from 'fs';
import path from 'path';
import { env } from '../../config/env';

/** SmartSWM layout: App_Data/uploads/hr/faces and hr/faces/tracks/yyyy-MM-dd. */
export function facesRoot(): string {
  return path.join(env.UPLOAD_ROOT, 'hr', 'faces');
}

export function enrollmentFileName(userId: number, index: 0 | 1 | 2): string {
  return index === 0 ? `${userId}.jpg` : `${userId}_${index}.jpg`;
}

export function enrollmentWebPath(userId: number, index: 0 | 1 | 2): string {
  return `/uploads/hr/faces/${enrollmentFileName(userId, index)}`;
}

/** Copy one enrollment shot to hr/faces/{id}.jpg, {id}_1.jpg, or {id}_2.jpg. */
export function saveEnrollmentPhoto(userId: number, file: Express.Multer.File, index: 0 | 1 | 2): string {
  const dir = facesRoot();
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, enrollmentFileName(userId, index));
  fs.copyFileSync(file.path, dest);
  if (path.resolve(file.path) !== path.resolve(dest) && fs.existsSync(file.path)) {
    fs.unlinkSync(file.path);
  }
  file.path = dest;
  return enrollmentWebPath(userId, index);
}

export function pakistanDay(now = new Date()): string {
  const local = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const y = local.getUTCFullYear();
  const m = String(local.getUTCMonth() + 1).padStart(2, '0');
  const d = String(local.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Check-in / check-out file:
 * hr/faces/tracks/2026-11-27/{id}_{HHmmssfff}_0.jpg
 */
export function saveTrackPhoto(userId: number, jpeg: Buffer, now = new Date()): string {
  const day = pakistanDay(now);
  const folder = path.join(facesRoot(), 'tracks', day);
  fs.mkdirSync(folder, { recursive: true });
  const local = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const stamp = [
    String(local.getUTCHours()).padStart(2, '0'),
    String(local.getUTCMinutes()).padStart(2, '0'),
    String(local.getUTCSeconds()).padStart(2, '0'),
    String(local.getUTCMilliseconds()).padStart(3, '0'),
  ].join('');
  const name = `${userId}_${stamp}_0.jpg`;
  fs.writeFileSync(path.join(folder, name), jpeg);
  return `/uploads/hr/faces/tracks/${day}/${name}`;
}

export function deleteEnrollmentFiles(userId: number): void {
  const dir = facesRoot();
  for (const index of [0, 1, 2] as const) {
    const file = path.join(dir, enrollmentFileName(userId, index));
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  const embedding = path.join(dir, `${userId}.emb.json`);
  if (fs.existsSync(embedding)) fs.unlinkSync(embedding);
  const legacy = path.join(env.UPLOAD_ROOT, 'faces', String(userId));
  if (fs.existsSync(legacy)) fs.rmSync(legacy, { recursive: true, force: true });
}
