import { apiClient } from './client';
import { ApiResponse, LoginResult } from '../types/api';

export const authApi = {
  loginMobile: async (cnic: string, password: string) => {
    const { data } = await apiClient.post<ApiResponse<LoginResult>>('/auth/login-mobile', {
      cnic,
      password,
    });
    return data.data;
  },
  logout: async (refreshToken: string) => {
    const { data } = await apiClient.post<ApiResponse<{ loggedOut: boolean }>>('/auth/logout', {
      refreshToken,
    });
    return data.data;
  },
  changePassword: async (currentPassword: string, newPassword: string) => {
    const { data } = await apiClient.post<ApiResponse<{ changed: boolean }>>(
      '/auth/change-password',
      { currentPassword, newPassword },
    );
    return data.data;
  },
};
