import { apiClient } from './client';
import { ApiResponse, Paginated, Role, User } from '../types/api';
import { config } from '../config';

export interface UpdateProfilePayload {
  fullName?: string;
  phone?: string | null;
  department?: string | null;
  designation?: string | null;
}

export interface CreateEmployeePayload {
  email: string;
  password: string;
  fullName: string;
  employeeId: string;
  department?: string;
  designation?: string;
  phone?: string;
  role?: Role;
}

export const usersApi = {
  me: async () => {
    const { data } = await apiClient.get<ApiResponse<User>>('/users/me');
    return data.data;
  },
  updateMe: async (payload: UpdateProfilePayload) => {
    const { data } = await apiClient.patch<ApiResponse<User>>('/users/me', payload);
    return data.data;
  },
  uploadPhoto: async (uri: string, fileName: string, mimeType: string) => {
    const form = new FormData();
    form.append('photo', {
      uri,
      name: fileName,
      type: mimeType,
    } as unknown as Blob);
    const { data } = await apiClient.post<ApiResponse<User>>('/users/me/photo', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },
  list: async (params?: { search?: string; page?: number; limit?: number; role?: Role }) => {
    const { data } = await apiClient.get<ApiResponse<Paginated<User>>>('/users', { params });
    return data.data;
  },
  getById: async (id: string) => {
    const { data } = await apiClient.get<ApiResponse<User>>(`/users/${id}`);
    return data.data;
  },
  create: async (payload: CreateEmployeePayload) => {
    const { data } = await apiClient.post<ApiResponse<User>>('/users', payload);
    return data.data;
  },
  update: async (id: string, payload: Partial<CreateEmployeePayload> & { isActive?: boolean }) => {
    const { data } = await apiClient.patch<ApiResponse<User>>(`/users/${id}`, payload);
    return data.data;
  },
  deactivate: async (id: string) => {
    const { data } = await apiClient.post<ApiResponse<User>>(`/users/${id}/deactivate`);
    return data.data;
  },
  resolvePhotoUrl: (path: string | null) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    return `${config.API_HOST}${path}`;
  },
};
