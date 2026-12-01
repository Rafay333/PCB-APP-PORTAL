import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { sendSuccess } from './utils/apiResponse';
import authRoutes from './modules/auth/auth.routes';
import usersRoutes from './modules/users/users.routes';
import attendanceRoutes from './modules/attendance/attendance.routes';
import leaveRoutes from './modules/leave/leave.routes';
import faceRoutes from './modules/face/face.routes';
import regionsRoutes from './modules/regions/regions.routes';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(','),
    credentials: true,
  }),
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

const uploadRoot = path.resolve(env.UPLOAD_ROOT);
if (!fs.existsSync(uploadRoot)) {
  fs.mkdirSync(uploadRoot, { recursive: true });
}
app.use('/uploads', express.static(uploadRoot));

app.get('/health', (_req, res) => {
  sendSuccess(res, { status: 'ok', faceRecognitionEnabled: env.FACE_RECOGNITION_ENABLED }, 'Healthy');
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/attendance', attendanceRoutes);
app.use('/api/v1/leave', leaveRoutes);
app.use('/api/v1/regions', regionsRoutes);
app.use('/api/v1/face', faceRoutes);
app.use('/api/face', faceRoutes);

app.use(errorHandler);

export default app;
