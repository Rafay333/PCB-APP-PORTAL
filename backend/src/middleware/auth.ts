import { NextFunction, Request, Response } from 'express';
import { Role } from '../domain/enums';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { asId } from '../utils/ids';
import { verifyAccessToken } from '../utils/jwt';
import { asyncHandler } from '../utils/asyncHandler';
import { parseUserRole } from '../utils/userSerializer';

export interface AuthUser {
  id: number;
  email: string;
  role: Role;
  department: string | null;
  regionId: number | null;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

export const authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new AppError('Unauthorized', 401);
  }

  const token = header.slice(7);
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new AppError('Invalid or expired token', 401);
  }

  if (payload.type !== 'access') {
    throw new AppError('Invalid token type', 401);
  }

  let userId: number;
  try {
    userId = asId(payload.sub);
  } catch {
    throw new AppError('Invalid or expired token', 401);
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) {
    throw new AppError('Unauthorized', 401);
  }

  req.user = {
    id: user.id,
    email: user.email,
    role: parseUserRole(user.role),
    department: user.department,
    regionId: user.regionId,
  };
  next();
});