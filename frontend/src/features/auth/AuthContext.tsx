import { createContext, useContext, type ReactNode } from 'react';
import type { UserDTO } from '../../api/types';

export interface AuthContextValue {
  user: UserDTO | null;
  token: string | null;
  sessionExpired: boolean;
  clearSessionExpired: () => void;
  setSession: (token: string, user: UserDTO) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <AuthContext.Provider
      value={{
        user: null,
        token: null,
        sessionExpired: false,
        clearSessionExpired: () => {},
        setSession: () => {},
        logout: () => {},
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
