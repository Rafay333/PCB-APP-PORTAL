import { Router } from 'express';
import { Role } from '../../domain/enums';
import { asyncHandler } from '../../utils/asyncHandler';
import { authenticate } from '../../middleware/auth';
import { requireRoles } from '../../middleware/roleGuard';
import { validate } from '../../middleware/validate';
import { leaveController } from './leave.controller';
import {
  applyLeaveSchema,
  leaveListQuerySchema,
  reviewLeaveSchema,
} from './leave.schema';

const router = Router();

router.use(authenticate);

router.post('/apply', validate(applyLeaveSchema), asyncHandler(leaveController.apply));
router.get(
  '/my',
  validate(leaveListQuerySchema, 'query'),
  asyncHandler(leaveController.myRequests),
);
router.get('/balance', asyncHandler(leaveController.balance));
router.get(
  '/pending',
  requireRoles(Role.ADMIN, Role.MANAGER),
  validate(leaveListQuerySchema, 'query'),
  asyncHandler(leaveController.pending),
);
router.post('/:id/cancel', asyncHandler(leaveController.cancel));
router.post(
  '/:id/review',
  requireRoles(Role.ADMIN, Role.MANAGER),
  validate(reviewLeaveSchema),
  asyncHandler(leaveController.review),
);

export default router;
