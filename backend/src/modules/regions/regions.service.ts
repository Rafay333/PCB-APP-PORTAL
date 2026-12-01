import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { CreateRegionInput } from './regions.schema';

function regionCode(name: string, code?: string): string {
  const source = (code?.trim() || name).toUpperCase();
  const slug = source.replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  return slug.slice(0, 50);
}

export class RegionsService {
  async list(regionId?: number | null) {
    return prisma.region.findMany({
      where: { isActive: true, ...(regionId ? { id: regionId } : {}) },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        code: true,
        name: true,
        isActive: true,
        _count: { select: { users: true, venues: true, districts: true } },
        districts: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
          select: { id: true, name: true, isActive: true },
        },
        venues: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
          select: {
            id: true,
            name: true,
            isActive: true,
            _count: { select: { users: true } },
          },
        },
      },
    });
  }

  async create(input: CreateRegionInput) {
    const code = regionCode(input.name, input.code);
    if (code.length < 2) {
      throw new AppError('Region code must be at least 2 characters', 400);
    }
    try {
      return await prisma.region.create({
        data: { name: input.name.trim(), code },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError('A region with this name or code already exists', 409);
      }
      throw err;
    }
  }

  async createVenue(regionId: number, name: string) {
    const region = await prisma.region.findUnique({ where: { id: regionId } });
    if (!region || !region.isActive) {
      throw new AppError('Region not found', 404);
    }
    try {
      return await prisma.venue.create({
        data: { name: name.trim(), regionId },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError('This venue already exists in that region', 409);
      }
      throw err;
    }
  }

  async createDistrict(regionId: number, name: string) {
    const region = await prisma.region.findUnique({ where: { id: regionId } });
    if (!region || !region.isActive) {
      throw new AppError('Region not found', 404);
    }
    try {
      return await prisma.district.create({
        data: { name: name.trim(), regionId },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError('This district already exists in that region', 409);
      }
      throw err;
    }
  }
}

export const regionsService = new RegionsService();