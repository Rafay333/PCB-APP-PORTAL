import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import {
  assertCanCaptureFor,
  deleteFaceEnrollment,
  getFaceStatus,
  registerFaceEnrollment,
  verifyFaceLive,
} from './face.service';
import { AppError } from '../../utils/AppError';
import { asId } from '../../utils/ids';

export const faceController = {
  status: async (req: Request, res: Response) => {
    const data = await getFaceStatus(req.user!.id);
    return sendSuccess(res, data, 'Face enrollment status');
  },

  register: async (req: Request, res: Response) => {
    const files = req.files as
      | { image0?: Express.Multer.File[]; image1?: Express.Multer.File[]; image2?: Express.Multer.File[] }
      | undefined;

    const payload = {
      image0: files?.image0?.[0],
      image1: files?.image1?.[0],
      image2: files?.image2?.[0],
    };

    const requested = req.body?.userId;
    const targetId =
      requested != null && String(requested).trim() !== '' ? asId(String(requested)) : req.user!.id;
    await assertCanCaptureFor(req.user!, targetId);
    const result = await registerFaceEnrollment(targetId, payload);
    const message = result.faceRecognitionEnabled
      ? 'Face registered with verification template'
      : 'Face photos saved (verification engine off on server)';
    return sendSuccess(res, result, message);
  },

  verify: async (req: Request, res: Response) => {
    const files = req.files as { image?: Express.Multer.File[] } | undefined;
    const single = req.file;
    const file = files?.image?.[0] ?? single;
    if (!file?.path) {
      throw new AppError('Face image required (field: image or image0)', 400);
    }
    const result = await verifyFaceLive(req.user!.id, file.path);
    return sendSuccess(res, result, result.matched ? 'Face matched' : 'Face did not match');
  },

  remove: async (req: Request, res: Response) => {
    await deleteFaceEnrollment(req.user!.id);
    return sendSuccess(res, { removed: true }, 'Face enrollment removed');
  },
};