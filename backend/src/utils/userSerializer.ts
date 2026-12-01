import { User } from '@prisma/client';
import { Role } from '../domain/enums';

export type ManagerSummary = {
  id: number;
  fullName: string;
  employeeId: string;
  email: string;
};

export type RegionSummary = {
  id: number;
  name: string;
  code: string;
};

export type VenueSummary = {
  id: number;
  name: string;
};

export type PublicUser = Omit<User, 'passwordHash'> & {
  manager?: ManagerSummary | null;
  region?: RegionSummary | null;
  venue?: VenueSummary | null;
  district?: string | null;
};

type UserWithRelations = User & {
  manager?: Pick<User, 'id' | 'fullName' | 'employeeId' | 'email'> | null;
  region?: RegionSummary | null;
  venue?: VenueSummary | null;
  district?: { id: number; name: string } | null;
};

export function toPublicUser(user: UserWithRelations): PublicUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, manager, region, venue, district: districtRow, ...rest } = user as User & {
    passwordHash?: string;
    manager?: UserWithRelations['manager'];
    region?: UserWithRelations['region'];
    venue?: UserWithRelations['venue'];
    district?: UserWithRelations['district'];
  };
  const publicUser: PublicUser = {
    ...(rest as Omit<User, 'passwordHash'>),
    district: districtRow?.name ?? null,
  };
  if (manager) {
    publicUser.manager = {
      id: manager.id,
      fullName: manager.fullName,
      employeeId: manager.employeeId,
      email: manager.email,
    };
  }
  if (region) {
    publicUser.region = region;
  }
  if (venue) {
    publicUser.venue = venue;
  }
  return publicUser;
}

export function parseUserRole(role: string): Role {
  if (
    role === Role.ADMIN ||
    role === Role.REGION_ADMIN ||
    role === Role.MANAGER ||
    role === Role.EMPLOYEE
  ) {
    return role;
  }
  return Role.EMPLOYEE;
}