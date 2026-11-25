import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { attendanceService } from './attendance.service';
import {
  CheckInInput,
  CheckOutInput,
  MonthlyQuery,
  ReportQuery,
} from './attendance.schema';

export class AttendanceController {
  checkIn = async (req: Request, res: Response) => {
    const record = await attendanceService.checkIn(req.user!.id, req.body as CheckInInput);
    return sendSuccess(res, record, 'Checked in successfully');
  };

  checkOut = async (req: Request, res: Response) => {
    const record = await attendanceService.checkOut(req.user!.id, req.body as CheckOutInput);
    return sendSuccess(res, record, 'Checked out successfully');
  };

  today = async (req: Request, res: Response) => {
    const data = await attendanceService.getToday(req.user!.id);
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
