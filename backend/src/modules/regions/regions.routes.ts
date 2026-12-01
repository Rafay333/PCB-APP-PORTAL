import { Router } from 'express';
import { Role } from '../../domain/enums';
import { asyncHandler } from '../../utils/asyncHandler';
import { authenticate } from '../../middleware/auth';
import { requireRoles } from '../../middleware/roleGuard';
import { validate } from '../../middleware/validate';
import { regionsController } from './regions.controller';
import { createDistrictSchema, createRegionSchema, createVenueSchema } from './regions.schema';

const router = Router();

router.use(authenticate);
router.get('/', requireRoles(Role.ADMIN, Role.REGION_ADMIN), asyncHandler(regionsController.list));
router.post(
  '/',
  requireRoles(Role.ADMIN),
  validate(createRegionSchema),
  asyncHandler(regionsController.create),
);
router.post(
  '/:id/venues',
  requireRoles(Role.ADMIN),
  validate(createVenueSchema),
  asyncHandler(regionsController.createVenue),
);
router.post(
  '/:id/districts',
  requireRoles(Role.ADMIN),
  validate(createDistrictSchema),
  asyncHandler(regionsController.createDistrict),
);

export default router;