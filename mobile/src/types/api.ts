export type Role = 'ADMIN' | 'REGION_ADMIN' | 'MANAGER' | 'EMPLOYEE';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'ON_LEAVE';
export type LeaveType = 'ANNUAL' | 'SICK' | 'CASUAL';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  employeeId: string;
  cnic?: string | null;
  department: string | null;
  designation: string | null;
  phone: string | null;
  profilePhoto: string | null;
  role: Role;
  isActive: boolean;
  faceRegistered: boolean;
  facePhotoPath?: string | null;
  faceTemplateId: string | null;
  faceRegisteredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResult extends AuthTokens {
  user: User;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  date: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  status: AttendanceStatus;
  notes: string | null;
  checkInLat?: number | null;
  checkInLng?: number | null;
  checkOutLat?: number | null;
  checkOutLng?: number | null;
  checkInPhotoPath?: string | null;
  checkOutPhotoPath?: string | null;
  faceScore?: number | null;
}

export interface TodayAttendance {
  date: string;
  attendance: AttendanceRecord | null;
  checkedIn: boolean;
  checkedOut: boolean;
}

export interface MonthlyAttendance {
  year: number;
  month: number;
  userId: string;
  records: AttendanceRecord[];
  summary: {
    present: number;
    halfDay: number;
    onLeave: number;
    absent: number;
    totalRecords: number;
  };
}

export interface LeaveBalance {
  id: string;
  userId: string;
  year: number;
  leaveType: LeaveType;
  total: number;
  used: number;
  remaining: number;
}

export interface LeaveRequest {
  id: string;
  userId: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  reviewedById: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  user?: Pick<User, 'id' | 'fullName' | 'employeeId' | 'department' | 'designation'>;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
