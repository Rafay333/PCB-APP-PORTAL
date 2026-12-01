import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { faceEnrollmentUpload } from '../../middleware/faceUpload';
import { asyncHandler } from '../../utils/asyncHandler';
import { faceController } from './face.controller';

const router = Router();

router.use(authenticate);

router.get('/status', asyncHandler(faceController.status));

router.post(
  '/register',
  faceEnrollmentUpload.fields([
    { name: 'image0', maxCount: 1 },
    { name: 'image1', maxCount: 1 },
    { name: 'image2', maxCount: 1 },
  ]),
  asyncHandler(faceController.register),
);

router.post(
  '/verify',
  faceEnrollmentUpload.single('image'),
  asyncHandler(faceController.verify),
);

router.delete('/me', asyncHandler(faceController.remove));

export default router;