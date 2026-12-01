import { Router } from 'express';
import { Role } from '../../domain/enums';
import { asyncHandler } from '../../utils/asyncHandler';
import { authenticate } from '../../middleware/auth';
import { requireRoles } from '../../middleware/roleGuard';
import { validate } from '../../middleware/validate';
import { profilePhotoUpload } from '../../middleware/upload';
import { usersController } from './users.controller';
import {
  createEmployeeSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
  updateProfileSchema,
} from './users.schema';

const router = Router();

router.use(authenticate);

router.get('/me', asyncHandler(usersController.me));
router.patch('/me', validate(updateProfileSchema), asyncHandler(usersController.updateMe));
router.post(
  '/me/photo',
  profilePhotoUpload.single('photo'),
  asyncHandler(usersController.uploadPhoto),
);

router.get(
  '/',
  requireRoles(Role.ADMIN, Role.REGION_ADMIN, Role.MANAGER),
  validate(listEmployeesQuerySchema, 'query'),
  asyncHandler(usersController.list),
);
router.post(
  '/',
  requireRoles(Role.ADMIN, Role.REGION_ADMIN, Role.MANAGER),
  validate(createEmployeeSchema),
  asyncHandler(usersController.create),
);
router.get(
  '/:id',
  requireRoles(Role.ADMIN, Role.REGION_ADMIN, Role.MANAGER),
  asyncHandler(usersController.getById),
);
router.patch(
  '/:id',
  requireRoles(Role.ADMIN, Role.REGION_ADMIN, Role.MANAGER),
  validate(updateEmployeeSchema),
  asyncHandler(usersController.update),
);
router.post(
  '/:id/deactivate',
  requireRoles(Role.ADMIN, Role.REGION_ADMIN, Role.MANAGER),
  asyncHandler(usersController.deactivate),
);

export default router;
