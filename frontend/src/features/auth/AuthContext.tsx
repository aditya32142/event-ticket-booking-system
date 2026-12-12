import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { configureApiClient } from '../../api/client';
import type { UserDTO } from '../../api/types';

const STORAGE_KEY = 'eventix_session';

interface StoredSession {
  token: string;
  user: UserDTO;
}

function isTokenExpired(token: string): boolean {
  try {
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return true;
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { exp?: number };
    if (typeof parsed.exp !== 'number') return false;
    return parsed.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function loadInitialSession(): StoredSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed.token || !parsed.user || isTokenExpired(parsed.token)) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return { token: parsed.token, user: parsed.user };
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export interface AuthContextValue {
  user: UserDTO | null;
  token: string | null;
  sessionExpired: boolean;
  isWakingServer: boolean;
  clearSessionExpired: () => void;
  setSession: (token: string, user: UserDTO) => void;
  updateUser: (user: UserDTO) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSessionState] = useState<StoredSession | null>(loadInitialSession);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [isWakingServer, setIsWakingServer] = useState(false);
  const tokenRef = useRef<string | null>(session?.token ?? null);
  tokenRef.current = session?.token ?? null;

  const setSession = useCallback(
    (token: string, user: UserDTO) => {
      const next: StoredSession = { token, user };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      tokenRef.current = token;
      setSessionState(next);
      setSessionExpired(false);
      queryClient.clear();
    },
    [queryClient],
  );

  const updateUser = useCallback((user: UserDTO) => {
    setSessionState((prev) => {
      if (!prev) return prev;
      const next: StoredSession = { token: prev.token, user };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const logout = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    tokenRef.current = null;
    setSessionState(null);
    setSessionExpired(false);
    queryClient.clear();
  }, [queryClient]);

  const handleUnauthorized = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    tokenRef.current = null;
    setSessionState(null);
    setSessionExpired(true);
    queryClient.clear();
  }, [queryClient]);

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false);
  }, []);

  useLayoutEffect(() => {
    configureApiClient({
      getToken: () => tokenRef.current,
      onUnauthorized: handleUnauthorized,
      onSlowRequest: setIsWakingServer,
    });
  }, [handleUnauthorized]);

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        token: session?.token ?? null,
        sessionExpired,
        isWakingServer,
        clearSessionExpired,
        setSession,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
