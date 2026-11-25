import { apiClient } from './client';
import { ApiResponse, AttendanceRecord, MonthlyAttendance, TodayAttendance } from '../types/api';

export const attendanceApi = {
  checkIn: async (notes?: string) => {
    const { data } = await apiClient.post<ApiResponse<AttendanceRecord>>('/attendance/check-in', {
      notes,
    });
    return data.data;
  },
  checkOut: async (notes?: string) => {
    const { data } = await apiClient.post<ApiResponse<AttendanceRecord>>('/attendance/check-out', {
      notes,
    });
    return data.data;
  },
  today: async () => {
    const { data } = await apiClient.get<ApiResponse<TodayAttendance>>('/attendance/today');
    return data.data;
  },
  monthly: async (year: number, month: number, userId?: string) => {
    const { data } = await apiClient.get<ApiResponse<MonthlyAttendance>>('/attendance/monthly', {
      params: { year, month, userId },
    });
    return data.data;
  },
  report: async (year: number, month: number, department?: string) => {
    const { data } = await apiClient.get<
      ApiResponse<{
        items: Array<
          AttendanceRecord & {
            user?: {
              id: string;
              fullName: string;
              employeeId: string;
              department: string | null;
              designation: string | null;
            };
          }
        >;
        summary: Record<string, number>;
      }>
    >('/attendance/report', { params: { year, month, department } });
    return data.data;
  },
};
