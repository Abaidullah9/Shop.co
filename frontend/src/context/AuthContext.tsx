import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import api from '../services/api';

interface User {
  _id: string;
  userName: string;
  userEmail: string;
  userRole: { _id: string; roleName: string } | string;
  roleName?: string; // convenience field
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (userData: User, roleData?: { roleName: string }) => void;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const getRoleName = (user: User | null): string => {
  if (!user) return '';
  if (typeof user.userRole === 'object' && user.userRole !== null) {
    return (user.userRole as { _id: string; roleName: string }).roleName || '';
  }
  return user.roleName || '';
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkAuth = async () => {
    try {
      const response = await api.get('/users/profile');
      if (response.data?.data) {
        setUser(response.data.data);
      }
    } catch (error: any) {
      if (error.response?.status === 401) {
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = (userData: User, roleData?: { roleName: string }) => {
    if (roleData) {
      // Attach roleName directly for immediate use
      setUser({ ...userData, roleName: roleData.roleName });
    } else {
      setUser(userData);
    }
  };

  const logout = async () => {
    try {
      await api.post('/users/logout');
      setUser(null);
      // Force navigation to clear any cached states
      window.location.href = '/auth/login';
    } catch (error) {
      console.error('Logout failed', error);
      // Still wipe user and redirect even if api fails
      setUser(null);
      window.location.href = '/auth/login';
    }
  };

  const isAdmin = getRoleName(user) === 'Admin';

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, checkAuth, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
