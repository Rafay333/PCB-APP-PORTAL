import { Request, Response } from 'express';
import { asId } from '../../utils/ids';
import { sendSuccess } from '../../utils/apiResponse';
import { leaveService } from './leave.service';
import { ApplyLeaveInput, LeaveListQuery, ReviewLeaveInput } from './leave.schema';

export class LeaveController {
  apply = async (req: Request, res: Response) => {
    const leave = await leaveService.apply(req.user!.id, req.body as ApplyLeaveInput);
    return sendSuccess(res, leave, 'Leave request submitted', 201);
  };

  myRequests = async (req: Request, res: Response) => {
    const data = await leaveService.myRequests(
      req.user!.id,
      req.query as unknown as LeaveListQuery,
    );
    return sendSuccess(res, data, 'Leave requests fetched');
  };

  balance = async (req: Request, res: Response) => {
    const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
    const data = await leaveService.getBalance(req.user!.id, year);
    return sendSuccess(res, data, 'Leave balance fetched');
  };

  cancel = async (req: Request, res: Response) => {
    const leave = await leaveService.cancel(req.user!.id, asId(req.params.id));
    return sendSuccess(res, leave, 'Leave request cancelled');
  };

  pending = async (req: Request, res: Response) => {
    const data = await leaveService.pendingForReview(
      req.user!,
      req.query as unknown as LeaveListQuery,
    );
    return sendSuccess(res, data, 'Pending leave requests fetched');
  };

  review = async (req: Request, res: Response) => {
    const leave = await leaveService.review(
      req.user!,
      asId(req.params.id),
      req.body as ReviewLeaveInput,
    );
    return sendSuccess(res, leave, 'Leave request reviewed');
  };
}

export const leaveController = new LeaveController();
