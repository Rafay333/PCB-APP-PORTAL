import { Router, Request, Response } from 'express';
import { sendError } from '../../utils/apiResponse';

const router = Router();

router.post('/register', (_req: Request, res: Response) => {
  return sendError(res, 'Not Implemented', 501);
});

router.post('/verify', (_req: Request, res: Response) => {
  return sendError(res, 'Not Implemented', 501);
});

router.delete('/:userId', (_req: Request, res: Response) => {
  return sendError(res, 'Not Implemented', 501);
});

export default router;
