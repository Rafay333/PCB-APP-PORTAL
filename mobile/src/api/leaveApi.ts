import { apiClient } from './client';
import {
  ApiResponse,
  LeaveBalance,
  LeaveRequest,
  LeaveStatus,
  LeaveType,
  Paginated,
} from '../types/api';

export interface ApplyLeavePayload {
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
}

export const leaveApi = {
  apply: async (payload: ApplyLeavePayload) => {
    const { data } = await apiClient.post<ApiResponse<LeaveRequest>>('/leave/apply', payload);
    return data.data;
  },
  myRequests: async (status?: LeaveStatus) => {
    const { data } = await apiClient.get<ApiResponse<Paginated<LeaveRequest>>>('/leave/my', {
      params: { status },
    });
    return data.data;
  },
  balance: async () => {
    const { data } = await apiClient.get<ApiResponse<LeaveBalance[]>>('/leave/balance');
    return data.data;
  },
  cancel: async (id: string) => {
    const { data } = await apiClient.post<ApiResponse<LeaveRequest>>(`/leave/${id}/cancel`);
    return data.data;
  },
  pending: async () => {
    const { data } = await apiClient.get<ApiResponse<Paginated<LeaveRequest>>>('/leave/pending');
    return data.data;
  },
  review: async (id: string, status: 'APPROVED' | 'REJECTED', reviewNote?: string) => {
    const { data } = await apiClient.post<ApiResponse<LeaveRequest>>(`/leave/${id}/review`, {
      status,
      reviewNote,
    });
    return data.data;
  },
};
