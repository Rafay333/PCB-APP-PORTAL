import { apiClient } from './client';
import { ApiResponse, AttendanceRecord, MonthlyAttendance, TodayAttendance } from '../types/api';

type MarkPayload = {
  notes?: string;
  latitude?: number;
  longitude?: number;
  /** CDA face attendance: exactly 3 live frames, image0–image2. */
  photos?: [string, string, string];
  markedForUserId?: string;
};

function markForm(payload?: MarkPayload): FormData {
  const form = new FormData();
  if (payload?.latitude != null) form.append('latitude', String(payload.latitude));
  if (payload?.longitude != null) form.append('longitude', String(payload.longitude));
  if (payload?.notes) form.append('notes', payload.notes);
  if (payload?.markedForUserId) form.append('markedForUserId', payload.markedForUserId);
  payload?.photos?.forEach((uri, index) => {
    form.append(`image${index}`, {
      uri,
      name: `image${index}.jpg`,
      type: 'image/jpeg',
    } as unknown as Blob);
  });
  return form;
}

export const attendanceApi = {
  checkIn: async (payload?: MarkPayload) => {
    const { data } = await apiClient.post<ApiResponse<AttendanceRecord>>(
      '/attendance/check-in',
      markForm(payload),
      { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 },
    );
    return data.data;
  },
  checkOut: async (payload?: MarkPayload) => {
    const { data } = await apiClient.post<ApiResponse<AttendanceRecord>>(
      '/attendance/check-out',
      markForm(payload),
      { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 },
    );
    return data.data;
  },
  today: async (userId?: string) => {
    const { data } = await apiClient.get<ApiResponse<TodayAttendance>>('/attendance/today', {
      params: userId ? { userId } : undefined,
    });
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
