import { LeaveType, Prisma, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { hashPassword } from '../../utils/password';
import { toPublicUser } from '../../utils/userSerializer';
import { AuthUser } from '../../middleware/auth';
import {
  CreateEmployeeInput,
  ListEmployeesQuery,
  UpdateEmployeeInput,
  UpdateProfileInput,
} from './users.schema';

async function ensureLeaveBalances(userId: string, year = new Date().getFullYear()) {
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

export class UsersService {
  async getMe(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError('User not found', 404);
    }
    return toPublicUser(user);
  }

  async updateProfile(userId: string, input: UpdateProfileInput) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: input,
    });
    return toPublicUser(user);
  }

  async updateProfilePhoto(userId: string, relativePath: string) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { profilePhoto: relativePath },
    });
    return toPublicUser(user);
  }

  async listEmployees(actor: AuthUser, query: ListEmployeesQuery) {
    const where: Prisma.UserWhereInput = {};

    if (actor.role === Role.MANAGER) {
      if (!actor.department) {
        return { items: [], total: 0, page: query.page, limit: query.limit };
      }
      where.department = actor.department;
      where.role = { in: [Role.EMPLOYEE, Role.MANAGER] };
    }

    if (query.department) {
      where.department = query.department;
    }
    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }
    if (query.search) {
      where.OR = [
        { fullName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { employeeId: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { fullName: 'asc' },
      }),
    ]);

    return {
      items: users.map(toPublicUser),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async getEmployeeById(actor: AuthUser, id: string) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new AppError('Employee not found', 404);
    }
    this.assertCanManage(actor, user.department, user.role);
    return toPublicUser(user);
  }

  async createEmployee(actor: AuthUser, input: CreateEmployeeInput) {
    if (actor.role === Role.MANAGER) {
      if (input.role !== Role.EMPLOYEE) {
        throw new AppError('Managers can only create employees', 403);
      }
      if (!actor.department || input.department !== actor.department) {
        throw new AppError('Managers can only create employees in their department', 403);
      }
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: input.email.toLowerCase() }, { employeeId: input.employeeId }],
      },
    });
    if (existing) {
      throw new AppError('Email or employee ID already exists', 409);
    }

    const passwordHash = await hashPassword(input.password);
    const user = await prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        passwordHash,
        fullName: input.fullName,
        employeeId: input.employeeId,
        department: input.department,
        designation: input.designation,
        phone: input.phone,
        role: input.role,
      },
    });

    await ensureLeaveBalances(user.id);
    return toPublicUser(user);
  }

  async updateEmployee(actor: AuthUser, id: string, input: UpdateEmployeeInput) {
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Employee not found', 404);
    }
    this.assertCanManage(actor, existing.department, existing.role);

    if (actor.role === Role.MANAGER) {
      if (input.role && input.role !== Role.EMPLOYEE) {
        throw new AppError('Managers cannot change roles to admin/manager', 403);
      }
      if (input.department && input.department !== actor.department) {
        throw new AppError('Managers cannot move employees to another department', 403);
      }
    }

    const { password, email, ...rest } = input;
    const data: Prisma.UserUpdateInput = { ...rest };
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
      });
      return toPublicUser(user);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError('Email or employee ID already exists', 409);
      }
      throw err;
    }
  }

  async deactivateEmployee(actor: AuthUser, id: string) {
    if (actor.id === id) {
      throw new AppError('You cannot deactivate your own account', 400);
    }
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Employee not found', 404);
    }
    this.assertCanManage(actor, existing.department, existing.role);

    const user = await prisma.user.update({
      where: { id },
      data: { isActive: false },
    });
    await prisma.refreshToken.deleteMany({ where: { userId: id } });
    return toPublicUser(user);
  }

  private assertCanManage(
    actor: AuthUser,
    targetDepartment: string | null,
    targetRole: Role,
  ): void {
    if (actor.role === Role.ADMIN) {
      return;
    }
    if (actor.role !== Role.MANAGER) {
      throw new AppError('Forbidden', 403);
    }
    if (!actor.department || actor.department !== targetDepartment) {
      throw new AppError('Forbidden: outside your department', 403);
    }
    if (targetRole === Role.ADMIN) {
      throw new AppError('Forbidden', 403);
    }
  }
}

export const usersService = new UsersService();
export { ensureLeaveBalances };
