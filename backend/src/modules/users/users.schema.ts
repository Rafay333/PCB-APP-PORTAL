import { z } from 'zod';
import { Role } from '@prisma/client';

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  phone: z.string().min(7).max(20).optional().nullable(),
  department: z.string().min(1).optional().nullable(),
  designation: z.string().min(1).optional().nullable(),
});

export const createEmployeeSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  employeeId: z.string().min(2),
  department: z.string().min(1).optional(),
  designation: z.string().min(1).optional(),
  phone: z.string().min(7).max(20).optional(),
  role: z.nativeEnum(Role).default(Role.EMPLOYEE),
});

export const updateEmployeeSchema = z.object({
  email: z.string().email().optional(),
  fullName: z.string().min(2).optional(),
  employeeId: z.string().min(2).optional(),
  department: z.string().min(1).optional().nullable(),
  designation: z.string().min(1).optional().nullable(),
  phone: z.string().min(7).max(20).optional().nullable(),
  role: z.nativeEnum(Role).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).optional(),
});

export const listEmployeesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  department: z.string().optional(),
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
