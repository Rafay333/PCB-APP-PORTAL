import { Router } from 'express';
import { Role } from '../../domain/enums';
import { asyncHandler } from '../../utils/asyncHandler';
import { authenticate } from '../../middleware/auth';
import { requireRoles } from '../../middleware/roleGuard';
import { faceEnrollmentUpload } from '../../middleware/faceUpload';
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

const attendancePhotos = faceEnrollmentUpload.fields([
  { name: 'image0', maxCount: 1 },
  { name: 'image1', maxCount: 1 },
  { name: 'image2', maxCount: 1 },
]);

router.post(
  '/check-in',
  attendancePhotos,
  validate(checkInSchema),
  asyncHandler(attendanceController.checkIn),
);
router.post(
  '/check-out',
  attendancePhotos,
  validate(checkOutSchema),
  asyncHandler(attendanceController.checkOut),
);
router.get('/today', asyncHandler(attendanceController.today));
router.get(
  '/monthly',
  validate(monthlyQuerySchema, 'query'),
  asyncHandler(attendanceController.monthly),
);
router.get(
  '/report',
  requireRoles(Role.ADMIN, Role.REGION_ADMIN, Role.MANAGER),
  validate(reportQuerySchema, 'query'),
  asyncHandler(attendanceController.report),
);

export default router;
