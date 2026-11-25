import { AttendanceStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { AuthUser } from '../../middleware/auth';
import { CheckInInput, CheckOutInput, MonthlyQuery, ReportQuery } from './attendance.schema';

function startOfDayUTC(date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function monthRange(year: number, month: number): { start: Date; end: Date } {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  return { start, end };
}

export class AttendanceService {
  async checkIn(userId: string, input: CheckInInput) {
    // TODO: face verification hook
    // When FACE_RECOGNITION_ENABLED is true, verify faceImage via IFaceService before check-in.
    if (env.FACE_RECOGNITION_ENABLED) {
      // Placeholder: plug in faceService.verifyFace(userId, input.faceImage) here.
      void input.faceImage;
    }

    const today = startOfDayUTC();
    const existing = await prisma.attendance.findUnique({
      where: { userId_date: { userId, date: today } },
    });

    if (existing?.checkInAt) {
      throw new AppError('Already checked in today', 400);
    }

    const record = existing
      ? await prisma.attendance.update({
          where: { id: existing.id },
          data: {
            checkInAt: new Date(),
            status: AttendanceStatus.PRESENT,
            notes: input.notes ?? existing.notes,
          },
        })
      : await prisma.attendance.create({
          data: {
            userId,
            date: today,
            checkInAt: new Date(),
            status: AttendanceStatus.PRESENT,
            notes: input.notes,
          },
        });

    return record;
  }

  async checkOut(userId: string, input: CheckOutInput) {
    // TODO: face verification hook
    // When FACE_RECOGNITION_ENABLED is true, verify faceImage via IFaceService before check-out.
    if (env.FACE_RECOGNITION_ENABLED) {
      void input.faceImage;
    }

    const today = startOfDayUTC();
    const existing = await prisma.attendance.findUnique({
      where: { userId_date: { userId, date: today } },
    });

    if (!existing?.checkInAt) {
      throw new AppError('You must check in before checking out', 400);
    }
    if (existing.checkOutAt) {
      throw new AppError('Already checked out today', 400);
    }

    const checkOutAt = new Date();
    const hoursWorked =
      (checkOutAt.getTime() - existing.checkInAt.getTime()) / (1000 * 60 * 60);
    const status =
      hoursWorked < 4 ? AttendanceStatus.HALF_DAY : AttendanceStatus.PRESENT;

    return prisma.attendance.update({
      where: { id: existing.id },
      data: {
        checkOutAt,
        status,
        notes: input.notes ?? existing.notes,
      },
    });
  }

  async getToday(userId: string) {
    const today = startOfDayUTC();
    const record = await prisma.attendance.findUnique({
      where: { userId_date: { userId, date: today } },
    });
    return {
      date: today,
      attendance: record,
      checkedIn: Boolean(record?.checkInAt),
      checkedOut: Boolean(record?.checkOutAt),
    };
  }

  async getMonthly(actor: AuthUser, query: MonthlyQuery) {
    const targetUserId = query.userId ?? actor.id;

    if (targetUserId !== actor.id) {
      if (actor.role === Role.EMPLOYEE) {
        throw new AppError('Forbidden', 403);
      }
      const target = await prisma.user.findUnique({ where: { id: targetUserId } });
      if (!target) {
        throw new AppError('User not found', 404);
      }
      if (
        actor.role === Role.MANAGER &&
        (!actor.department || actor.department !== target.department)
      ) {
        throw new AppError('Forbidden: outside your department', 403);
      }
    }

    const { start, end } = monthRange(query.year, query.month);
    const records = await prisma.attendance.findMany({
      where: {
        userId: targetUserId,
        date: { gte: start, lte: end },
      },
      orderBy: { date: 'asc' },
    });

    const summary = {
      present: records.filter((r) => r.status === AttendanceStatus.PRESENT).length,
      halfDay: records.filter((r) => r.status === AttendanceStatus.HALF_DAY).length,
      onLeave: records.filter((r) => r.status === AttendanceStatus.ON_LEAVE).length,
      absent: records.filter((r) => r.status === AttendanceStatus.ABSENT).length,
      totalRecords: records.length,
    };

    return {
      year: query.year,
      month: query.month,
      userId: targetUserId,
      records,
      summary,
    };
  }

  async getReport(actor: AuthUser, query: ReportQuery) {
    const { start, end } = monthRange(query.year, query.month);
    const where: Prisma.AttendanceWhereInput = {
      date: { gte: start, lte: end },
    };

    if (query.userId) {
      where.userId = query.userId;
    }

    if (actor.role === Role.MANAGER) {
      if (!actor.department) {
        return { year: query.year, month: query.month, items: [], summary: {} };
      }
      where.user = { department: actor.department };
    } else if (query.department) {
      where.user = { department: query.department };
    }

    const records = await prisma.attendance.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            employeeId: true,
            department: true,
            designation: true,
          },
        },
      },
      orderBy: [{ date: 'asc' }, { user: { fullName: 'asc' } }],
    });

    const byStatus = records.reduce<Record<string, number>>((acc, r) => {
      acc[r.status] = (acc[r.status] ?? 0) + 1;
      return acc;
    }, {});

    return {
      year: query.year,
      month: query.month,
      items: records,
      summary: byStatus,
    };
  }
}

export const attendanceService = new AttendanceService();
