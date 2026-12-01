import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

// Scheduled task starts Node with cwd System32. Always read backend\.env next to this package.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('*'),
  FACE_RECOGNITION_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  /** SmartSWM face_service base URL, e.g. http://127.0.0.1:8000 */
  FACE_SERVICE_URL: z.string().optional(),
  FACE_SERVICE_API_KEY: z.string().optional(),
  FACE_MATCH_THRESHOLD: z.coerce.number().default(0.45),
  LEAVE_ANNUAL_DAYS: z.coerce.number().default(14),
  LEAVE_SICK_DAYS: z.coerce.number().default(10),
  LEAVE_CASUAL_DAYS: z.coerce.number().default(5),
  UPLOAD_ROOT: z.string().default('./uploads'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
