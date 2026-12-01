import axios from 'axios';
import { config } from '../config';
import type { ApiResponse } from '../types/api';

const TOKEN_KEY = 'pcb_portal_access';
const REFRESH_KEY = 'pcb_portal_refresh';
const REMEMBER_KEY = 'pcb_portal_remember';
const REMEMBER_EMAIL_KEY = 'pcb_portal_email';

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function setTokens(access: string, refresh: string) {
  localStorage.setItem(TOKEN_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export async function getRememberedEmail(): Promise<{ remember: boolean; email: string }> {
  const remember = localStorage.getItem(REMEMBER_KEY) === '1';
  const email = localStorage.getItem(REMEMBER_EMAIL_KEY) ?? '';
  return { remember, email };
}

export async function setRememberedEmail(remember: boolean, email: string): Promise<void> {
  if (remember) {
    localStorage.setItem(REMEMBER_KEY, '1');
    localStorage.setItem(REMEMBER_EMAIL_KEY, email);
  } else {
    localStorage.removeItem(REMEMBER_KEY);
    localStorage.removeItem(REMEMBER_EMAIL_KEY);
  }
}

export const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((req) => {
  const token = getAccessToken();
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || !original || original._retry) {
      return Promise.reject(error);
    }
    if (original.url?.includes('/auth/login') || original.url?.includes('/auth/refresh')) {
      return Promise.reject(error);
    }
    original._retry = true;
    const refresh = getRefreshToken();
    if (!refresh) {
      clearTokens();
      return Promise.reject(error);
    }
    try {
      const { data } = await axios.post<ApiResponse<{ accessToken: string; refreshToken: string }>>(
        `${config.apiBaseUrl}/auth/refresh`,
        { refreshToken: refresh },
      );
      setTokens(data.data.accessToken, data.data.refreshToken);
      original.headers.Authorization = `Bearer ${data.data.accessToken}`;
      return api(original);
    } catch {
      clearTokens();
      return Promise.reject(error);
    }
  },
);