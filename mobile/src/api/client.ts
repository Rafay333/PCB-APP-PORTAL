import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { config } from '../config';
import { ApiResponse, AuthTokens } from '../types/api';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from '../utils/storage';

export const apiClient = axios.create({
  baseURL: config.API_BASE_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (token: string | null) => void;
  reject: (error: unknown) => void;
}> = [];

function flushQueue(error: unknown, token: string | null) {
  pendingQueue.forEach((p) => {
    if (error) {
      p.reject(error);
    } else {
      p.resolve(token);
    }
  });
  pendingQueue = [];
}

apiClient.interceptors.request.use(async (req: InternalAxiosRequestConfig) => {
  if (config.OFFLINE_UI_ONLY) {
    return Promise.reject(new axios.CanceledError('Offline UI-only mode'));
  }
  const token = await getAccessToken();
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (error.response?.status !== 401 || !original || original._retry) {
      return Promise.reject(error);
    }

    if (
      original.url?.includes('/auth/login') ||
      original.url?.includes('/auth/login-mobile') ||
      original.url?.includes('/auth/refresh')
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({
          resolve: (token) => {
            if (!token) {
              reject(error);
              return;
            }
            original.headers.Authorization = `Bearer ${token}`;
            resolve(apiClient(original));
          },
          reject,
        });
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        throw error;
      }

      const { data } = await axios.post<ApiResponse<AuthTokens>>(
        `${config.API_BASE_URL}/auth/refresh`,
        { refreshToken },
      );

      await saveTokens(data.data.accessToken, data.data.refreshToken);
      flushQueue(null, data.data.accessToken);
      original.headers.Authorization = `Bearer ${data.data.accessToken}`;
      return apiClient(original);
    } catch (refreshError) {
      flushQueue(refreshError, null);
      await clearTokens();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const apiMessage = (error.response?.data as ApiResponse<unknown> | undefined)?.message;
    return apiMessage || error.message || fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
