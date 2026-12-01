import { z } from 'zod';
import { optionalId } from '../../utils/ids';

export const checkInSchema = z.object({
  notes: z.string().max(500).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  markedForUserId: optionalId,
  faceImage: z.string().optional(),
});

export const checkOutSchema = z.object({
  notes: z.string().max(500).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  markedForUserId: optionalId,
  faceImage: z.string().optional(),
});

export const monthlyQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).default(new Date().getFullYear()),
  month: z.coerce.number().int().min(1).max(12).default(new Date().getMonth() + 1),
  userId: optionalId,
});

export const reportQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).default(new Date().getFullYear()),
  month: z.coerce.number().int().min(1).max(12).default(new Date().getMonth() + 1),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  regionIds: z.string().optional(),
  venueId: optionalId,
  status: z.string().optional(),
  search: z.string().optional(),
  department: z.string().optional(),
  userId: optionalId,
});

export type CheckInInput = z.infer<typeof checkInSchema>;
export type CheckOutInput = z.infer<typeof checkOutSchema>;
export type MonthlyQuery = z.infer<typeof monthlyQuerySchema>;
export type ReportQuery = z.infer<typeof reportQuerySchema>;
