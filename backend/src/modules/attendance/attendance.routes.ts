import { Router } from 'express';
import { Role } from '@prisma/client';
import { asyncHandler } from '../../utils/asyncHandler';
import { authenticate } from '../../middleware/auth';
import { requireRoles } from '../../middleware/roleGuard';
import { validate } from '../../middleware/validate';
import { attendanceController } from './attendance.controller';
import {
  checkInSchema,
  checkOutSchema,
  monthlyQuerySchema,
  reportQuerySchema,
} from './attendance.schema';

const router = Router();

router.use(authenticate);

router.post('/check-in', validate(checkInSchema), asyncHandler(attendanceController.checkIn));
router.post('/check-out', validate(checkOutSchema), asyncHandler(attendanceController.checkOut));
router.get('/today', asyncHandler(attendanceController.today));
router.get(
  '/monthly',
  validate(monthlyQuerySchema, 'query'),
  asyncHandler(attendanceController.monthly),
);
router.get(
  '/report',
  requireRoles(Role.ADMIN, Role.MANAGER),
  validate(reportQuerySchema, 'query'),
  asyncHandler(attendanceController.report),
);

export default router;
