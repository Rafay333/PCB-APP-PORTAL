import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { asId } from '../../utils/ids';
import { assertCanCaptureFor, AttendanceFaceFiles } from '../face/face.service';
import { attendanceService } from './attendance.service';
import {
  CheckInInput,
  CheckOutInput,
  MonthlyQuery,
  ReportQuery,
} from './attendance.schema';

export class AttendanceController {
  checkIn = async (req: Request, res: Response) => {
    const record = await attendanceService.checkIn(
      req.user!,
      req.body as CheckInInput,
      facePhotos(req),
    );
    return sendSuccess(res, record, 'Checked in successfully');
  };

  checkOut = async (req: Request, res: Response) => {
    const record = await attendanceService.checkOut(
      req.user!,
      req.body as CheckOutInput,
      facePhotos(req),
    );
    return sendSuccess(res, record, 'Checked out successfully');
  };

  today = async (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId.trim() : '';
    const userId = requested ? asId(requested) : req.user!.id;
    if (userId !== req.user!.id) {
      await assertCanCaptureFor(req.user!, userId);
    }
    const data = await attendanceService.getToday(userId);
    return sendSuccess(res, data, 'Today attendance fetched');
  };

  monthly = async (req: Request, res: Response) => {
    const data = await attendanceService.getMonthly(
      req.user!,
      req.query as unknown as MonthlyQuery,
    );
    return sendSuccess(res, data, 'Monthly attendance fetched');
  };

  report = async (req: Request, res: Response) => {
    const data = await attendanceService.getReport(
      req.user!,
      req.query as unknown as ReportQuery,
    );
    return sendSuccess(res, data, 'Attendance report fetched');
  };
}

export const attendanceController = new AttendanceController();

function facePhotos(req: Request): AttendanceFaceFiles {
  const files = req.files as
    | {
        image0?: Express.Multer.File[];
        image1?: Express.Multer.File[];
        image2?: Express.Multer.File[];
      }
    | undefined;
  return {
    image0: files?.image0?.[0],
    image1: files?.image1?.[0],
    image2: files?.image2?.[0],
  };
}
