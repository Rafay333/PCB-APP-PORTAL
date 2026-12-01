export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

export type Role = 'ADMIN' | 'REGION_ADMIN' | 'MANAGER' | 'EMPLOYEE';

export type ManagerSummary = {
  id: string;
  fullName: string;
  employeeId: string;
  email: string;
};

export type RegionRef = {
  id: string;
  name: string;
  code: string;
};

export type VenueRef = {
  id: string;
  name: string;
};

export type PublicUser = {
  id: string;
  email: string;
  fullName: string;
  employeeId: string;
  department: string | null;
  designation: string | null;
  district?: string | null;
  districtId?: string | null;
  phone: string | null;
  profilePhoto: string | null;
  role: Role;
  isActive: boolean;
  managerId: string | null;
  regionId?: string | null;
  venueId?: string | null;
  cnic?: string | null;
  faceRegistered: boolean;
  facePhotoPath: string | null;
  faceRegisteredAt: string | null;
  manager?: ManagerSummary | null;
  region?: RegionRef | null;
  venue?: VenueRef | null;
  createdAt: string;
  updatedAt: string;
};

export type AuthPayload = {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
};

export type UserListResult = {
  items: PublicUser[];
  total: number;
  page: number;
  limit: number;
};

export type VenueSummary = {
  id: string;
  name: string;
  isActive: boolean;
  regionId?: string;
  regionName?: string;
  managerName?: string | null;
  enrolled?: number;
  _count?: { users: number };
};

export type DistrictSummary = {
  id: string;
  name: string;
  isActive: boolean;
  regionId?: string;
};

export type RegionSummary = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  _count: { users: number; venues: number; districts?: number };
  venues?: VenueSummary[];
  districts?: DistrictSummary[];
};

export type AttendanceUser = {
  id: string;
  fullName: string;
  employeeId: string;
  department: string | null;
  designation: string | null;
  cnic?: string | null;
  role?: string;
  regionId?: string | null;
  venueId?: string | null;
  regionName?: string;
  venueName?: string;
  supervisorName?: string | null;
  faceRegistered?: boolean;
  facePhotoPath?: string | null;
};

export type AttendanceRecord = {
  id: string;
  date: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  checkInLat: number | null;
  checkInLng: number | null;
  checkOutLat?: number | null;
  checkOutLng?: number | null;
  checkInPhotoPath?: string | null;
  checkOutPhotoPath?: string | null;
  status: string;
  notes: string | null;
  suspicious?: boolean;
  user: AttendanceUser;
};

export type AttendanceReport = {
  year: number;
  month: number;
  includesRoster?: boolean;
  items: AttendanceRecord[];
  summary: Record<string, number>;
};
