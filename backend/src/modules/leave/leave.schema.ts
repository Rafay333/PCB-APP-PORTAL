import { z } from 'zod';
import { LeaveStatus, LeaveType } from '../../domain/enums';

const leaveTypeValues = [LeaveType.ANNUAL, LeaveType.SICK, LeaveType.CASUAL] as const;
const leaveStatusValues = [
  LeaveStatus.PENDING,
  LeaveStatus.APPROVED,
  LeaveStatus.REJECTED,
  LeaveStatus.CANCELLED,
] as const;

export const applyLeaveSchema = z.object({
  leaveType: z.enum(leaveTypeValues),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'startDate must be YYYY-MM-DD'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'endDate must be YYYY-MM-DD'),
  reason: z.string().min(3).max(1000),
});

export const reviewLeaveSchema = z.object({
  status: z.enum([LeaveStatus.APPROVED, LeaveStatus.REJECTED]),
  reviewNote: z.string().max(1000).optional(),
});

export const leaveListQuerySchema = z.object({
  status: z.enum(leaveStatusValues).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type ApplyLeaveInput = z.infer<typeof applyLeaveSchema>;
export type ReviewLeaveInput = z.infer<typeof reviewLeaveSchema>;
export type LeaveListQuery = z.infer<typeof leaveListQuerySchema>;