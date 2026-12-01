import { z } from 'zod';
import { Role } from '../../domain/enums';
import { cnicDigits, formatCnic } from '../../utils/cnic';
import { optionalFk, optionalId } from '../../utils/ids';

const cnicField = z
  .string()
  .trim()
  .max(20)
  .optional()
  .nullable()
  .transform((value) => {
    if (value == null || value === '') return null;
    return formatCnic(value);
  })
  .refine((value) => value == null || cnicDigits(value).length === 13, 'CNIC must be 13 digits');

const districtNameField = z
  .string()
  .trim()
  .max(200)
  .optional()
  .nullable()
  .transform((value) => (value == null || value === '' ? null : value));

const roleValues = [Role.ADMIN, Role.REGION_ADMIN, Role.MANAGER, Role.EMPLOYEE] as const;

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
  cnic: cnicField,
  districtId: optionalFk,
  district: districtNameField,
  department: z.string().min(1).optional(),
  designation: z.string().min(1).optional(),
  phone: z.string().min(7).max(20).optional(),
  role: z.enum(roleValues).default(Role.EMPLOYEE),
  managerId: optionalFk,
  regionId: optionalFk,
  venueId: optionalFk,
});

export const updateEmployeeSchema = z.object({
  email: z.string().email().optional(),
  fullName: z.string().min(2).optional(),
  employeeId: z.string().min(2).optional(),
  cnic: cnicField,
  districtId: optionalFk,
  district: districtNameField,
  department: z.string().min(1).optional().nullable(),
  designation: z.string().min(1).optional().nullable(),
  phone: z.string().min(7).max(20).optional().nullable(),
  role: z.enum(roleValues).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).optional(),
  managerId: optionalFk,
  regionId: optionalFk,
  venueId: optionalFk,
});

export const listEmployeesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  department: z.string().optional(),
  role: z.enum(roleValues).optional(),
  managerId: optionalId,
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

export const adminResetPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8)
    .regex(/[A-Za-z]/, 'New password must contain a letter')
    .regex(/[0-9]/, 'New password must contain a number'),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
export type AdminResetPasswordInput = z.infer<typeof adminResetPasswordSchema>;