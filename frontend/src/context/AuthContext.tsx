import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import type { User as SharedUser } from '@shared/types';
import api from '../services/api';

export interface AuthUser extends SharedUser {
  roleName?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (userData: AuthUser, roleData?: { roleName: string } | string) => void;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const getRoleName = (user: AuthUser | null): string => {
  if (!user) return '';
  if (typeof user.userRole === 'object' && user.userRole !== null) {
    return user.userRole.roleName || '';
  }
  return user.roleName || '';
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkAuth = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await api.get('/users/profile', { signal });
      if (response.data?.data) {
        setUser(response.data.data);
      }
    } catch (error: unknown) {
      if ((error as { name?: string })?.name === 'CanceledError') return;
      const axiosErr = error as { response?: { status?: number } };
      if (axiosErr.response?.status === 401) {
        setUser(null);
      }
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkAuth(controller.signal);
    return () => controller.abort();
  }, [checkAuth]);

  const login = useCallback((userData: AuthUser, roleData?: { roleName: string } | string) => {
    const resolvedRoleName = typeof roleData === 'string' ? roleData : roleData?.roleName;
    if (resolvedRoleName) {
      setUser({ ...userData, roleName: resolvedRoleName });
    } else {
      setUser(userData);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/users/logout');
    } catch {
      // Clear local auth state even if network logout fails
    } finally {
      setUser(null);
    }
  }, []);

  const isAdmin = getRoleName(user).toLowerCase() === 'admin';

  const value = useMemo(
    () => ({ user, isLoading, login, logout, checkAuth, isAdmin }),
    [user, isLoading, login, logout, checkAuth, isAdmin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// oxlint-disable-next-line react/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
