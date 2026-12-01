import { Prisma } from '@prisma/client';
import { AttendanceStatus, Role } from '../../domain/enums';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { AuthUser } from '../../middleware/auth';
import { AttendanceFaceFiles, matchAttendancePhotos } from '../face/face.service';
import { CheckInInput, CheckOutInput, MonthlyQuery, ReportQuery } from './attendance.schema';

function startOfDayUTC(date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function monthRange(year: number, month: number): { start: Date; end: Date } {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  return { start, end };
}

async function resolveAttendanceSubject(
  actor: AuthUser,
  markedForUserId?: number,
): Promise<{ userId: number; markedByUserId: number | null }> {
  const targetId = markedForUserId ?? actor.id;
  if (targetId === actor.id) {
    return { userId: targetId, markedByUserId: null };
  }

  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target || !target.isActive) {
    throw new AppError('User not found', 404);
  }

  if (actor.role === Role.ADMIN) {
    return { userId: targetId, markedByUserId: actor.id };
  }
  if (actor.role === Role.MANAGER && target.managerId === actor.id) {
    return { userId: targetId, markedByUserId: actor.id };
  }
  if (actor.role === Role.REGION_ADMIN && actor.regionId && target.regionId === actor.regionId) {
    return { userId: targetId, markedByUserId: actor.id };
  }
  throw new AppError('Forbidden: cannot mark attendance for this user', 403);
}

export class AttendanceService {
  async checkIn(actor: AuthUser, input: CheckInInput, files?: AttendanceFaceFiles) {
    const { userId, markedByUserId } = await resolveAttendanceSubject(
      actor,
      input.markedForUserId,
    );
    const face = await matchAttendancePhotos(userId, files, 'check-in', {
      latitude: input.latitude,
      longitude: input.longitude,
    });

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
            checkInLat: input.latitude,
            checkInLng: input.longitude,
            checkInPhotoPath: face.photoPath,
            markedByUserId: markedByUserId ?? existing.markedByUserId,
          },
        })
      : await prisma.attendance.create({
          data: {
            userId,
            date: today,
            checkInAt: new Date(),
            status: AttendanceStatus.PRESENT,
            notes: input.notes,
            checkInLat: input.latitude,
            checkInLng: input.longitude,
            checkInPhotoPath: face.photoPath,
            markedByUserId,
          },
        });

    return { ...record, faceScore: face.score };
  }

  async checkOut(actor: AuthUser, input: CheckOutInput, files?: AttendanceFaceFiles) {
    const { userId } = await resolveAttendanceSubject(actor, input.markedForUserId);
    const face = await matchAttendancePhotos(userId, files, 'check-out', {
      latitude: input.latitude,
      longitude: input.longitude,
    });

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

    const record = await prisma.attendance.update({
      where: { id: existing.id },
      data: {
        checkOutAt,
        status,
        notes: input.notes ?? existing.notes,
        checkOutLat: input.latitude,
        checkOutLng: input.longitude,
        checkOutPhotoPath: face.photoPath,
      },
    });
    return { ...record, faceScore: face.score };
  }

  async getToday(userId: number) {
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
      if (actor.role === Role.MANAGER && target.managerId !== actor.id && target.id !== actor.id) {
        throw new AppError('Forbidden: outside your team', 403);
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
    const from = query.fromDate ? new Date(`${query.fromDate}T00:00:00.000Z`) : monthRange(query.year, query.month).start;
    const to = query.toDate ? new Date(`${query.toDate}T00:00:00.000Z`) : monthRange(query.year, query.month).end;
    const where: Prisma.AttendanceWhereInput = {
      date: { gte: from, lte: to },
    };

    if (query.userId) {
      where.userId = query.userId;
    }
    if (query.status && query.status !== 'Suspicious') {
      where.status = query.status;
    }

    const requestedRegionIds = (query.regionIds ?? '')
      .split(',')
      .map((id) => Number(id.trim()))
      .filter((id) => Number.isInteger(id) && id > 0);

    const userWhere: Prisma.UserWhereInput = {};
    if (actor.role === Role.MANAGER) {
      userWhere.OR = [{ managerId: actor.id }, { id: actor.id }];
    } else if (actor.role === Role.REGION_ADMIN) {
      if (!actor.regionId) {
        throw new AppError('Regional administrator has no region assigned', 403);
      }
      userWhere.regionId = actor.regionId;
    } else if (requestedRegionIds.length > 0) {
      userWhere.regionId = { in: requestedRegionIds };
    }
    if (query.venueId) {
      const venueId = Number(query.venueId);
      if (Number.isInteger(venueId) && venueId > 0) userWhere.venueId = venueId;
    }
    if (query.department) {
      userWhere.department = query.department;
    }
    if (query.search) {
      const q = query.search;
      userWhere.AND = [
        {
          OR: [
            { fullName: { contains: q } },
            { email: { contains: q } },
            { employeeId: { contains: q } },
            { cnic: { contains: q } },
          ],
        },
      ];
    }

    if (Object.keys(userWhere).length > 0) {
      where.user = userWhere;
    }

    const userSelect = {
      id: true,
      fullName: true,
      employeeId: true,
      cnic: true,
      role: true,
      department: true,
      designation: true,
      faceRegistered: true,
      facePhotoPath: true,
      regionId: true,
      venueId: true,
      region: { select: { name: true } },
      venue: { select: { name: true } },
      manager: { select: { fullName: true, employeeId: true } },
    } as const;

    const singleDay = from.getTime() === to.getTime();
    if (singleDay) {
      const staff = await prisma.user.findMany({
        where: { ...userWhere, isActive: true, role: Role.EMPLOYEE },
        select: {
          ...userSelect,
          attendances: { where: { date: from }, take: 1 },
        },
        orderBy: { fullName: 'asc' },
      });

      let items = staff.map((user) => {
        const record = user.attendances[0];
        return {
          id: record?.id ?? `absent-${user.id}`,
          userId: user.id,
          date: from,
          checkInAt: record?.checkInAt ?? null,
          checkOutAt: record?.checkOutAt ?? null,
          checkInLat: record?.checkInLat ?? null,
          checkInLng: record?.checkInLng ?? null,
          checkOutLat: record?.checkOutLat ?? null,
          checkOutLng: record?.checkOutLng ?? null,
          checkInPhotoPath: record?.checkInPhotoPath ?? null,
          checkOutPhotoPath: record?.checkOutPhotoPath ?? null,
          status: record?.status ?? AttendanceStatus.ABSENT,
          notes: record?.notes ?? null,
          user: {
            id: user.id,
            fullName: user.fullName,
            employeeId: user.employeeId,
            cnic: user.cnic,
            role: user.role,
            department: user.department,
            designation: user.designation,
            faceRegistered: user.faceRegistered,
            facePhotoPath: user.facePhotoPath,
            regionId: user.regionId,
            venueId: user.venueId,
            regionName: user.region?.name,
            venueName: user.venue?.name,
            supervisorName: user.manager?.fullName ?? null,
          },
        };
      });

      if (query.status && query.status !== 'Suspicious') {
        items = items.filter((row) =>
          query.status === AttendanceStatus.ABSENT ? !row.checkInAt : row.status === query.status,
        );
      }

      const summary = items.reduce<Record<string, number>>((acc, row) => {
        const key = row.checkInAt ? row.status : AttendanceStatus.ABSENT;
        acc[key] = (acc[key] ?? 0) + 1;
        return acc;
      }, {});

      return {
        year: query.year,
        month: query.month,
        includesRoster: true,
        items,
        summary,
      };
    }

    const records = await prisma.attendance.findMany({
      where,
      include: {
        user: { select: userSelect },
      },
      orderBy: [{ date: 'asc' }, { user: { fullName: 'asc' } }],
    });

    const byStatus = records.reduce<Record<string, number>>((acc, r) => {
      acc[r.status] = (acc[r.status] ?? 0) + 1;
      return acc;
    }, {});

    const items = records.map((record) => ({
      ...record,
      user: {
        ...record.user,
        regionName: record.user.region?.name,
        venueName: record.user.venue?.name,
        supervisorName: record.user.manager?.fullName ?? null,
      },
    }));

    return {
      year: query.year,
      month: query.month,
      includesRoster: false,
      items,
      summary: byStatus,
    };
  }
}

export const attendanceService = new AttendanceService();
