import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { comparePassword, hashPassword } from '../../utils/password';
import {
  getRefreshExpiryDate,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/jwt';
import { parseUserRole, toPublicUser } from '../../utils/userSerializer';
import { Role } from '../../domain/enums';
import { cnicDigits, formatCnic } from '../../utils/cnic';
import {
  ChangePasswordInput,
  LoginInput,
  LoginMobileInput,
  LogoutInput,
  RefreshInput,
} from './auth.schema';

export class AuthService {
  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      include: {
        region: { select: { id: true, name: true, code: true } },
        venue: { select: { id: true, name: true } },
      },
    });
    if (!user || !user.isActive) {
      throw new AppError('Invalid email or password', 401);
    }

    const valid = await comparePassword(input.password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password', 401);
    }

    const accessToken = signAccessToken({
      sub: String(user.id),
      email: user.email,
      role: parseUserRole(user.role),
    });
    const refreshToken = signRefreshToken({ sub: String(user.id) });

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: getRefreshExpiryDate(),
      },
    });

    return {
      user: toPublicUser(user),
      accessToken,
      refreshToken,
    };
  }

  async loginMobile(input: LoginMobileInput) {
    const formatted = formatCnic(input.cnic);
    const digits = cnicDigits(input.cnic);

    const user = await prisma.user.findFirst({
      where: {
        isActive: true,
        OR: [
          { cnic: formatted },
          ...(digits.length === 13 ? [{ cnic: digits }] : []),
          ...(digits.length >= 10 ? [{ employeeId: digits }] : []),
        ],
      },
    });

    if (!user) {
      throw new AppError('Invalid CNIC or password', 401);
    }

    const role = parseUserRole(user.role);
    if (role === Role.ADMIN || role === Role.REGION_ADMIN) {
      throw new AppError('Use the admin portal for this account', 403);
    }

    const valid = await comparePassword(input.password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid CNIC or password', 401);
    }

    const accessToken = signAccessToken({
      sub: String(user.id),
      email: user.email,
      role,
    });
    const refreshToken = signRefreshToken({ sub: String(user.id) });

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: getRefreshExpiryDate(),
      },
    });

    return {
      user: toPublicUser(user),
      accessToken,
      refreshToken,
    };
  }

  async refresh(input: RefreshInput) {
    let payload;
    try {
      payload = verifyRefreshToken(input.refreshToken);
    } catch {
      throw new AppError('Invalid or expired refresh token', 401);
    }

    if (payload.type !== 'refresh') {
      throw new AppError('Invalid token type', 401);
    }

    const stored = await prisma.refreshToken.findUnique({
      where: { token: input.refreshToken },
      include: { user: true },
    });

    if (!stored || stored.expiresAt < new Date() || !stored.user.isActive) {
      throw new AppError('Invalid or expired refresh token', 401);
    }

    const accessToken = signAccessToken({
      sub: String(stored.user.id),
      email: stored.user.email,
      role: parseUserRole(stored.user.role),
    });
    const newRefreshToken = signRefreshToken({ sub: String(stored.user.id) });

    await prisma.$transaction([
      prisma.refreshToken.delete({ where: { id: stored.id } }),
      prisma.refreshToken.create({
        data: {
          token: newRefreshToken,
          userId: stored.user.id,
          expiresAt: getRefreshExpiryDate(),
        },
      }),
    ]);

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(input: LogoutInput) {
    await prisma.refreshToken.deleteMany({ where: { token: input.refreshToken } });
    return { loggedOut: true };
  }

  async changePassword(userId: number, input: ChangePasswordInput) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const valid = await comparePassword(input.currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError('Current password is incorrect', 400);
    }

    const passwordHash = await hashPassword(input.newPassword);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    await prisma.refreshToken.deleteMany({ where: { userId } });

    return { changed: true };
  }
}

export const authService = new AuthService();
