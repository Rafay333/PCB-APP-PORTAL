import { Prisma } from '@prisma/client';
import { LeaveType, Role } from '../../domain/enums';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { formatCnic } from '../../utils/cnic';
import { hashPassword } from '../../utils/password';
import { toPublicUser } from '../../utils/userSerializer';
import { AuthUser } from '../../middleware/auth';
import {
  AdminResetPasswordInput,
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
  UpdateProfileInput,
} from './users.schema';

const userInclude = {
  manager: {
    select: { id: true, fullName: true, employeeId: true, email: true },
  },
  region: {
    select: { id: true, name: true, code: true },
  },
  venue: {
    select: { id: true, name: true },
  },
  district: {
    select: { id: true, name: true },
  },
} satisfies Prisma.UserInclude;

async function ensureLeaveBalances(userId: number, year = new Date().getFullYear()) {
  const defaults: { leaveType: LeaveType; total: number }[] = [
    { leaveType: LeaveType.ANNUAL, total: env.LEAVE_ANNUAL_DAYS },
    { leaveType: LeaveType.SICK, total: env.LEAVE_SICK_DAYS },
    { leaveType: LeaveType.CASUAL, total: env.LEAVE_CASUAL_DAYS },
  ];

  await Promise.all(
    defaults.map((item) =>
      prisma.leaveBalance.upsert({
        where: {
          userId_year_leaveType: {
            userId,
            year,
            leaveType: item.leaveType,
          },
        },
        create: {
          userId,
          year,
          leaveType: item.leaveType,
          total: item.total,
          used: 0,
        },
        update: {},
      }),
    ),
  );
}

async function resolveDistrict(
  districtId: number | null | undefined,
  districtName: string | null | undefined,
  regionId: number | null | undefined,
  role: Role,
): Promise<number | null> {
  if (!districtId && districtName && regionId) {
    const existing = await prisma.district.findFirst({
      where: { regionId, name: districtName, isActive: true },
    });
    if (existing) return assertDistrict(existing.id, regionId, role);
    try {
      const created = await prisma.district.create({
        data: { regionId, name: districtName.trim() },
      });
      return created.id;
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const again = await prisma.district.findFirst({ where: { regionId, name: districtName } });
        if (again) return again.id;
      }
      throw err;
    }
  }
  return assertDistrict(districtId, regionId, role);
}

async function assertDistrict(
  districtId: number | null | undefined,
  regionId: number | null | undefined,
  role: Role,
): Promise<number | null> {
  if (!districtId) {
    if (role === Role.EMPLOYEE && regionId) {
      const available = await prisma.district.count({ where: { regionId, isActive: true } });
      if (available > 0) {
        throw new AppError('Select a district from this region', 400);
      }
    }
    return null;
  }
  const district = await prisma.district.findUnique({ where: { id: districtId } });
  if (!district || !district.isActive) {
    throw new AppError('District not found', 404);
  }
  if (regionId && district.regionId !== regionId) {
    throw new AppError('District does not belong to the selected region', 400);
  }
  return district.id;
}

async function assertVenue(
  venueId: number | null | undefined,
  regionId: number | null | undefined,
): Promise<number | null> {
  if (!venueId) return null;
  const venue = await prisma.venue.findUnique({ where: { id: venueId } });
  if (!venue || !venue.isActive) {
    throw new AppError('Venue not found', 404);
  }
  if (regionId && venue.regionId !== regionId) {
    throw new AppError('Venue does not belong to the selected region', 400);
  }
  return venue.id;
}

async function assertManagerAssignment(
  role: Role,
  managerId: number | null | undefined,
  actor: AuthUser,
): Promise<number | null | undefined> {
  if (role !== Role.EMPLOYEE) {
    if (managerId) {
      throw new AppError('Only employees can be assigned to a manager', 400);
    }
    return null;
  }

  if (!managerId) {
    throw new AppError('Employees must have a manager assigned', 400);
  }

  const manager = await prisma.user.findUnique({ where: { id: managerId } });
  if (!manager || !manager.isActive) {
    throw new AppError('Manager not found', 404);
  }
  if (manager.role !== Role.MANAGER && manager.role !== Role.ADMIN) {
    throw new AppError('Selected user is not a manager', 400);
  }
  if (actor.role === Role.MANAGER && managerId !== actor.id) {
    throw new AppError('Managers can only assign employees to themselves', 403);
  }
  return managerId;
}

export class UsersService {
  async getMe(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: userInclude,
    });
    if (!user) {
      throw new AppError('User not found', 404);
    }
    return toPublicUser(user);
  }

  async updateProfile(userId: number, input: UpdateProfileInput) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: input,
      include: userInclude,
    });
    return toPublicUser(user);
  }

  async updateProfilePhoto(userId: number, relativePath: string) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { profilePhoto: relativePath },
      include: userInclude,
    });
    return toPublicUser(user);
  }

  async listManagers(actor: AuthUser) {
    if (actor.role !== Role.ADMIN && actor.role !== Role.REGION_ADMIN && actor.role !== Role.MANAGER) {
      throw new AppError('Forbidden', 403);
    }
    const where: Prisma.UserWhereInput = {
      isActive: true,
      role: { in: [Role.MANAGER, Role.ADMIN, Role.REGION_ADMIN] },
    };
    if (actor.role === Role.MANAGER) {
      where.id = actor.id;
    }
    if (actor.role === Role.REGION_ADMIN) {
      where.regionId = actor.regionId;
    }
    const users = await prisma.user.findMany({
      where,
      orderBy: { fullName: 'asc' },
      select: { id: true, fullName: true, employeeId: true, email: true, role: true },
    });
    return users;
  }

  async listEmployees(actor: AuthUser, query: ListEmployeesQuery) {
    const where: Prisma.UserWhereInput = {};

    if (actor.role === Role.MANAGER) {
      where.OR = [{ managerId: actor.id }, { id: actor.id }];
    }
    if (actor.role === Role.REGION_ADMIN) {
      if (!actor.regionId) {
        throw new AppError('Regional administrator has no region assigned', 403);
      }
      where.regionId = actor.regionId;
    }

    if (query.managerId) {
      where.managerId = query.managerId;
    }
    if (query.role) {
      where.role = query.role;
    }
    if (query.department) {
      where.department = query.department;
    }
    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }
    if (query.search) {
      const search = [
        { fullName: { contains: query.search } },
        { email: { contains: query.search } },
        { employeeId: { contains: query.search } },
        { cnic: { contains: query.search } },
      ];
      where.AND = where.AND
        ? ([] as Prisma.UserWhereInput[]).concat(where.AND as Prisma.UserWhereInput[], {
            OR: search,
          })
        : { OR: search };
    }

    const skip = (query.page - 1) * query.limit;
    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { fullName: 'asc' },
        include: userInclude,
      }),
    ]);

    return {
      items: users.map(toPublicUser),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async getEmployeeById(actor: AuthUser, id: number) {
    const user = await prisma.user.findUnique({
      where: { id },
      include: userInclude,
    });
    if (!user) {
      throw new AppError('Employee not found', 404);
    }
    this.assertCanManage(actor, user);
    return toPublicUser(user);
  }

  async createEmployee(actor: AuthUser, input: CreateEmployeeInput) {
    if (actor.role === Role.MANAGER) {
      if (input.role !== Role.EMPLOYEE) {
        throw new AppError('Managers can only create employees', 403);
      }
    }
    if (actor.role === Role.REGION_ADMIN) {
      if (input.role === Role.ADMIN || input.role === Role.REGION_ADMIN) {
        throw new AppError('Regional administrators cannot create other admins', 403);
      }
    }

    const managerId = await assertManagerAssignment(input.role, input.managerId ?? null, actor);
    const regionId =
      actor.role === Role.REGION_ADMIN ? actor.regionId ?? undefined : (input.regionId ?? undefined);
    if (input.role === Role.REGION_ADMIN && !regionId) {
      throw new AppError('Regional administrators must be assigned a region', 400);
    }

    const venueId = await assertVenue(input.venueId ?? null, regionId ?? null);
    const districtId = await resolveDistrict(
      input.districtId ?? null,
      input.district ?? null,
      regionId ?? null,
      input.role,
    );
    const cnic = input.cnic ? formatCnic(input.cnic) : null;
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: input.email.toLowerCase() },
          { employeeId: input.employeeId },
          ...(cnic ? [{ cnic }] : []),
        ],
      },
    });
    if (existing) {
      throw new AppError('Email, employee ID, or CNIC already exists', 409);
    }

    const passwordHash = await hashPassword(input.password);
    const user = await prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        passwordHash,
        fullName: input.fullName,
        employeeId: input.employeeId,
        cnic,
        department: input.department,
        designation: input.designation,
        phone: input.phone,
        role: input.role,
        managerId: managerId ?? undefined,
        regionId,
        venueId: venueId ?? undefined,
        districtId: districtId ?? undefined,
      },
      include: userInclude,
    });

    await ensureLeaveBalances(user.id);
    return toPublicUser(user);
  }

  async updateEmployee(actor: AuthUser, id: number, input: UpdateEmployeeInput) {
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Employee not found', 404);
    }
    this.assertCanManage(actor, existing);

    if (actor.role === Role.MANAGER) {
      if (input.role && input.role !== Role.EMPLOYEE) {
        throw new AppError('Managers cannot change roles to admin/manager', 403);
      }
      if (input.managerId !== undefined && input.managerId !== actor.id) {
        throw new AppError('Managers cannot reassign employees to another manager', 403);
      }
    }

    const nextRole = (input.role ?? existing.role) as Role;
    let managerId: number | null | undefined = input.managerId;
    if (input.managerId !== undefined || input.role !== undefined) {
      managerId = await assertManagerAssignment(
        nextRole,
        managerId === undefined ? existing.managerId : managerId,
        actor,
      );
    }

    const { password, email, managerId: _mid, regionId, venueId, districtId, district: districtName, cnic, ...rest } = input;
    const data: Prisma.UserUpdateInput = { ...rest };
    if (cnic !== undefined) {
      data.cnic = cnic ? formatCnic(cnic) : null;
    }
    if (input.managerId !== undefined || input.role !== undefined) {
      data.manager = managerId
        ? { connect: { id: managerId } }
        : { disconnect: true };
    }
    if (actor.role === Role.ADMIN && regionId !== undefined) {
      data.region = regionId ? { connect: { id: regionId } } : { disconnect: true };
    }
    const targetRegionId =
      actor.role === Role.REGION_ADMIN
        ? actor.regionId
        : regionId !== undefined
          ? regionId
          : existing.regionId;
    if (venueId !== undefined && actor.role !== Role.MANAGER) {
      const nextVenueId = await assertVenue(venueId, targetRegionId);
      data.venue = nextVenueId ? { connect: { id: nextVenueId } } : { disconnect: true };
    }
    if ((districtId !== undefined || districtName !== undefined) && actor.role !== Role.MANAGER) {
      const nextDistrictId = await resolveDistrict(districtId, districtName, targetRegionId, nextRole);
      data.district = nextDistrictId ? { connect: { id: nextDistrictId } } : { disconnect: true };
    }
    if (email) {
      data.email = email.toLowerCase();
    }
    if (password) {
      data.passwordHash = await hashPassword(password);
    }

    try {
      const user = await prisma.user.update({
        where: { id },
        data,
        include: userInclude,
      });
      return toPublicUser(user);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError('Email, employee ID, or CNIC already exists', 409);
      }
      throw err;
    }
  }

  async adminResetPassword(actor: AuthUser, id: number, input: AdminResetPasswordInput) {
    if (actor.role !== Role.ADMIN) {
      throw new AppError('Forbidden', 403);
    }
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Employee not found', 404);
    }
    const passwordHash = await hashPassword(input.newPassword);
    await prisma.user.update({
      where: { id },
      data: { passwordHash },
    });
    await prisma.refreshToken.deleteMany({ where: { userId: id } });
    return { id, email: existing.email };
  }

  async deactivateEmployee(actor: AuthUser, id: number) {
    if (actor.id === id) {
      throw new AppError('You cannot deactivate your own account', 400);
    }
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Employee not found', 404);
    }
    this.assertCanManage(actor, existing);

    const user = await prisma.user.update({
      where: { id },
      data: { isActive: false },
      include: userInclude,
    });
    await prisma.refreshToken.deleteMany({ where: { userId: id } });
    return toPublicUser(user);
  }

  private assertCanManage(
    actor: AuthUser,
    target: {
      department: string | null;
      role: string;
      managerId: number | null;
      id: number;
      regionId?: number | null;
    },
  ): void {
    if (actor.role === Role.ADMIN) {
      return;
    }
    if (actor.role === Role.REGION_ADMIN) {
      if (actor.regionId && target.regionId === actor.regionId) {
        return;
      }
      throw new AppError('Forbidden: outside your region', 403);
    }
    if (actor.role !== Role.MANAGER) {
      throw new AppError('Forbidden', 403);
    }
    if (target.role === Role.ADMIN) {
      throw new AppError('Forbidden', 403);
    }
    if (target.id === actor.id) {
      return;
    }
    if (target.managerId !== actor.id) {
      throw new AppError('Forbidden: not your team member', 403);
    }
  }
}

export const usersService = new UsersService();
export { ensureLeaveBalances };