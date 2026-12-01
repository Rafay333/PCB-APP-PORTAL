import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, clearTokens, getAccessToken, setTokens } from '../api/client';
import type { ApiResponse, AuthPayload, PublicUser, Role } from '../types/api';

const PORTAL_ROLES: Role[] = ['ADMIN', 'REGION_ADMIN'];

function isPortalRole(role: string): role is Role {
  return PORTAL_ROLES.includes(role as Role);
}

type AuthContextValue = {
  user: PublicUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get<ApiResponse<PublicUser>>('/users/me');
      if (!isPortalRole(data.data.role)) {
        clearTokens();
        setUser(null);
      } else {
        setUser(data.data);
      }
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post<ApiResponse<AuthPayload>>('/auth/login', { email, password });
    if (!isPortalRole(data.data.user.role)) {
      throw new Error('Only administrators can use this portal.');
    }
    setTokens(data.data.accessToken, data.data.refreshToken);
    setUser(data.data.user);
  }, []);

  const logout = useCallback(async () => {
    const refresh = localStorage.getItem('pcb_portal_refresh');
    try {
      if (refresh) {
        await api.post('/auth/logout', { refreshToken: refresh });
      }
    } catch {
      // ignore
    }
    clearTokens();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout }),
    [user, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}