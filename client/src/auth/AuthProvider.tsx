import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthUser, LoginRequest, RegisterRequest } from '@appify/shared';
import { authApi } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';

type Status = 'loading' | 'authed' | 'guest';

interface AuthContextValue {
  status: Status;
  user: AuthUser | null;
  login: (creds: LoginRequest) => Promise<AuthUser>;
  register: (data: RegisterRequest) => Promise<AuthUser>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);

  const becomeGuest = useCallback(() => {
    setUser(null);
    setStatus('guest');
    queryClient.clear();
  }, [queryClient]);

  const loadMe = useCallback(async () => {
    try {
      setUser(await authApi.me());
      setStatus('authed');
    } catch {
      setUser(null);
      setStatus('guest');
    }
  }, []);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  useEffect(() => {
    setUnauthorizedHandler(becomeGuest);
  }, [becomeGuest]);

  const login = useCallback(async (creds: LoginRequest) => {
    const u = await authApi.login(creds);
    setUser(u);
    setStatus('authed');
    return u;
  }, []);

  const register = useCallback(async (data: RegisterRequest) => {
    const u = await authApi.register(data);
    setUser(u);
    setStatus('authed');
    return u;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      becomeGuest();
    }
  }, [becomeGuest]);

  return (
    <AuthContext.Provider value={{ status, user, login, register, logout, reload: loadMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
