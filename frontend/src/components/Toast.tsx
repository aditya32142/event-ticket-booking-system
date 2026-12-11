import { createContext, useContext, type ReactNode } from 'react';

export function ToastProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useToast() {
  return { showToast: (_msg: string, _tone?: 'success' | 'error') => {} };
}
