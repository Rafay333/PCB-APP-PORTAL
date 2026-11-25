import { create } from 'zustand';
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
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isHydrating: true,

  hydrate: async () => {
    try {
      const token = await getAccessToken();
      if (!token) {
        set({ user: null, isAuthenticated: false });
        return;
      }
      const user = await usersApi.me();
      set({ user, isAuthenticated: true });
    } catch {
      try {
        await clearTokens();
      } catch {
        // ignore storage clear errors
      }
      set({ user: null, isAuthenticated: false });
    } finally {
      set({ isHydrating: false });
    }
  },

  login: async (email, password) => {
    const result = await authApi.login(email, password);
    await saveTokens(result.accessToken, result.refreshToken);
    set({ user: result.user, isAuthenticated: true });
  },

  logout: async () => {
    try {
      const refreshToken = await getRefreshToken();
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // ignore logout API errors
    } finally {
      await clearTokens();
      set({ user: null, isAuthenticated: false });
    }
  },

  setUser: (user) => set({ user, isAuthenticated: true }),
}));
