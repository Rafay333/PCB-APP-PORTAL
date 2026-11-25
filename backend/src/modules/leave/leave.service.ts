import { AttendanceStatus, LeaveStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { AuthUser } from '../../middleware/auth';
import { ensureLeaveBalances } from '../users/users.service';
import { ApplyLeaveInput, LeaveListQuery, ReviewLeaveInput } from './leave.schema';

function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function countLeaveDays(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  if (ms < 0) {
    return -1;
  }
  return Math.floor(ms / (1000 * 60 * 60 * 24)) + 1;
}

function eachDate(start: Date, end: Date): Date[] {
  const dates: Date[] = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    dates.push(new Date(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

export class LeaveService {
  async apply(userId: string, input: ApplyLeaveInput) {
    const startDate = parseDateOnly(input.startDate);
    const endDate = parseDateOnly(input.endDate);
    const days = countLeaveDays(startDate, endDate);
    if (days < 1) {
      throw new AppError('endDate must be on or after startDate', 400);
    }

    const year = startDate.getUTCFullYear();
    await ensureLeaveBalances(userId, year);

    const balance = await prisma.leaveBalance.findUnique({
      where: {
        userId_year_leaveType: {
          userId,
          year,
          leaveType: input.leaveType,
        },
      },
    });

    if (!balance) {
      throw new AppError('Leave balance not found', 404);
    }

    const remaining = balance.total - balance.used;
    if (days > remaining) {
      throw new AppError(`Insufficient leave balance. Remaining: ${remaining}`, 400);
    }

    const overlap = await prisma.leaveRequest.findFirst({
      where: {
        userId,
        status: { in: [LeaveStatus.PENDING, LeaveStatus.APPROVED] },
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
    });
    if (overlap) {
      throw new AppError('Overlapping leave request exists', 409);
    }

    return prisma.leaveRequest.create({
      data: {
        userId,
        leaveType: input.leaveType,
        startDate,
        endDate,
        days,
        reason: input.reason,
      },
    });
  }

  async myRequests(userId: string, query: LeaveListQuery) {
    const where: Prisma.LeaveRequestWhereInput = { userId };
    if (query.status) {
      where.status = query.status;
    }
    const skip = (query.page - 1) * query.limit;
    const [total, items] = await Promise.all([
      prisma.leaveRequest.count({ where }),
      prisma.leaveRequest.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  async getBalance(userId: string, year = new Date().getFullYear()) {
    await ensureLeaveBalances(userId, year);
    const balances = await prisma.leaveBalance.findMany({
      where: { userId, year },
      orderBy: { leaveType: 'asc' },
    });
    return balances.map((b) => ({
      ...b,
      remaining: b.total - b.used,
    }));
  }

  async cancel(userId: string, leaveId: string) {
    const leave = await prisma.leaveRequest.findUnique({ where: { id: leaveId } });
    if (!leave || leave.userId !== userId) {
      throw new AppError('Leave request not found', 404);
    }
    if (leave.status !== LeaveStatus.PENDING) {
      throw new AppError('Only pending leave requests can be cancelled', 400);
    }
    return prisma.leaveRequest.update({
      where: { id: leaveId },
      data: { status: LeaveStatus.CANCELLED },
    });
  }

  async pendingForReview(actor: AuthUser, query: LeaveListQuery) {
    const where: Prisma.LeaveRequestWhereInput = {
      status: query.status ?? LeaveStatus.PENDING,
    };

    if (actor.role === Role.MANAGER) {
      if (!actor.department) {
        return { items: [], total: 0, page: query.page, limit: query.limit };
      }
      where.user = { department: actor.department };
    }

    const skip = (query.page - 1) * query.limit;
    const [total, items] = await Promise.all([
      prisma.leaveRequest.count({ where }),
      prisma.leaveRequest.findMany({
        where,
        skip,
        take: query.limit,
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
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async review(actor: AuthUser, leaveId: string, input: ReviewLeaveInput) {
    const leave = await prisma.leaveRequest.findUnique({
      where: { id: leaveId },
      include: { user: true },
    });
    if (!leave) {
      throw new AppError('Leave request not found', 404);
    }
    if (leave.status !== LeaveStatus.PENDING) {
      throw new AppError('Leave request is not pending', 400);
    }
    if (
      actor.role === Role.MANAGER &&
      (!actor.department || actor.department !== leave.user.department)
    ) {
      throw new AppError('Forbidden: outside your department', 403);
    }

    if (input.status === LeaveStatus.REJECTED) {
      return prisma.leaveRequest.update({
        where: { id: leaveId },
        data: {
          status: LeaveStatus.REJECTED,
          reviewedById: actor.id,
          reviewedAt: new Date(),
          reviewNote: input.reviewNote,
        },
      });
    }

    const year = leave.startDate.getUTCFullYear();
    await ensureLeaveBalances(leave.userId, year);
    const balance = await prisma.leaveBalance.findUnique({
      where: {
        userId_year_leaveType: {
          userId: leave.userId,
          year,
          leaveType: leave.leaveType,
        },
      },
    });
    if (!balance) {
      throw new AppError('Leave balance not found', 404);
    }
    if (balance.used + leave.days > balance.total) {
      throw new AppError('Insufficient leave balance to approve', 400);
    }

    const dates = eachDate(leave.startDate, leave.endDate);

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.leaveRequest.update({
        where: { id: leaveId },
        data: {
          status: LeaveStatus.APPROVED,
          reviewedById: actor.id,
          reviewedAt: new Date(),
          reviewNote: input.reviewNote,
        },
      });

      await tx.leaveBalance.update({
        where: { id: balance.id },
        data: { used: { increment: leave.days } },
      });

      for (const date of dates) {
        await tx.attendance.upsert({
          where: {
            userId_date: { userId: leave.userId, date },
          },
          create: {
            userId: leave.userId,
            date,
            status: AttendanceStatus.ON_LEAVE,
          },
          update: {
            status: AttendanceStatus.ON_LEAVE,
          },
        });
      }

      return updated;
    });

    return result;
  }
}

export const leaveService = new LeaveService();
