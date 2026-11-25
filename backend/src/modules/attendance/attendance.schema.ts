import { z } from 'zod';

export const checkInSchema = z.object({
  notes: z.string().max(500).optional(),
  // Accepted for future face verification; ignored while FACE_RECOGNITION_ENABLED=false
  faceImage: z.string().optional(),
});

export const checkOutSchema = z.object({
  notes: z.string().max(500).optional(),
  faceImage: z.string().optional(),
});

export const monthlyQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).default(new Date().getFullYear()),
  month: z.coerce.number().int().min(1).max(12).default(new Date().getMonth() + 1),
  userId: z.string().uuid().optional(),
});

export const reportQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).default(new Date().getFullYear()),
  month: z.coerce.number().int().min(1).max(12).default(new Date().getMonth() + 1),
  department: z.string().optional(),
  userId: z.string().uuid().optional(),
});

export type CheckInInput = z.infer<typeof checkInSchema>;
export type CheckOutInput = z.infer<typeof checkOutSchema>;
export type MonthlyQuery = z.infer<typeof monthlyQuerySchema>;
export type ReportQuery = z.infer<typeof reportQuerySchema>;
