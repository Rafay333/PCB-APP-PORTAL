import axios from 'axios';
import { create } from 'zustand';
import { config } from '../config';
import { User } from '../types/api';
import { authApi } from '../api/authApi';
import { usersApi } from '../api/usersApi';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from '../utils/storage';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  /** Temporary offline UI mode (no backend calls required). */
  isBypassSession: boolean;
  hydrate: () => Promise<void>;
  login: (cnic: string, password: string) => Promise<void>;
  /** Temporary: skip credentials and enter the app. Remove when auth is restored. */
  bypassLogin: () => void;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  refreshUser: () => Promise<User>;
}

const DEV_BYPASS_USER: User = {
  id: 'dev-bypass',
  email: 'employee@pcb.gov.pk',
  fullName: 'PCB Employee',
  employeeId: 'PCB-EMP-001',
  department: 'Operations',
  designation: 'Employee',
  phone: null,
  profilePhoto: null,
  role: 'EMPLOYEE',
  isActive: true,
  faceRegistered: true,
  faceTemplateId: null,
  faceRegisteredAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isHydrating: true,
  isBypassSession: false,

  hydrate: async () => {
    if (config.OFFLINE_UI_ONLY) {
      set({ isHydrating: false });
      return;
    }
    try {
      const token = await getAccessToken();
      if (!token) {
        set({ user: null, isAuthenticated: false, isBypassSession: false });
        return;
      }
      const user = await usersApi.me();
      set({ user, isAuthenticated: true, isBypassSession: false });
    } catch {
      try {
        await clearTokens();
      } catch {
        // ignore storage clear errors
      }
      set({ user: null, isAuthenticated: false, isBypassSession: false });
    } finally {
      set({ isHydrating: false });
    }
  },

  login: async (cnic, password) => {
    const result = await authApi.loginMobile(cnic, password);
    await saveTokens(result.accessToken, result.refreshToken);
    set({ user: result.user, isAuthenticated: true, isBypassSession: false });
  },

  bypassLogin: () => {
    set({
      user: DEV_BYPASS_USER,
      isAuthenticated: true,
      isHydrating: false,
      isBypassSession: true,
    });
  },

  logout: async () => {
    // Clear local session first so the UI always returns to login.
    set({ user: null, isAuthenticated: false, isBypassSession: false });
    if (config.OFFLINE_UI_ONLY) {
      try {
        await clearTokens();
      } catch {
        // ignore
      }
      return;
    }
    try {
      const refreshToken = await getRefreshToken();
      await clearTokens();
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      try {
        await clearTokens();
      } catch {
        // ignore storage clear errors
      }
    }
  },

  setUser: (user) => set({ user, isAuthenticated: true, isBypassSession: false }),

  refreshUser: async () => {
    if (config.OFFLINE_UI_ONLY) {
      const current = get().user ?? DEV_BYPASS_USER;
      set({ user: current, isAuthenticated: true });
      return current;
    }
    try {
      const user = await usersApi.me();
      set({ user, isAuthenticated: true, isBypassSession: false });
      return user;
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      if (status === 401 || status === 404) {
        set({ user: null, isAuthenticated: false, isBypassSession: false });
        try {
          await clearTokens();
        } catch {
          // ignore storage clear errors
        }
      }
      throw error;
    }
  },
}));
