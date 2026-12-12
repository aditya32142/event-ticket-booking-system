import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginAsDemo } from '../../api/authApi';
import { ApiError } from '../../api/client';
import { useAuth } from './AuthContext';

export function DemoLoginButtons({ onError }: { onError: (msg: string | null) => void }) {
  const { setSession, clearSessionExpired } = useAuth();
  const navigate = useNavigate();
  const [loadingRole, setLoadingRole] = useState<'user' | 'admin' | null>(null);

  async function handleDemo(role: 'user' | 'admin') {
    onError(null);
    clearSessionExpired();
    setLoadingRole(role);
    try {
      const data = await loginAsDemo(role);
      setSession(data.token, data.user);
      void navigate('/');
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Quick demo sign-in failed.');
    } finally {
      setLoadingRole(null);
    }
  }

  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
        Quick Demo Access
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={loadingRole !== null}
          onClick={() => void handleDemo('user')}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          <svg
            className="h-3.5 w-3.5 shrink-0"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M10 8a3 3 0 100-6 3 3 0 000 6zM3.465 14.493a1.23 1.23 0 00.41 1.412A9.957 9.957 0 0010 18c2.31 0 4.438-.784 6.131-2.1.43-.333.604-.903.408-1.41a7.002 7.002 0 00-13.074.003z" />
          </svg>
          <span>{loadingRole === 'user' ? 'Signing in...' : 'Test Customer'}</span>
        </button>
        <button
          type="button"
          disabled={loadingRole !== null}
          onClick={() => void handleDemo('admin')}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 border border-indigo-400/30 px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-indigo-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          <svg
            className="h-3.5 w-3.5 shrink-0 text-violet-300"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M9.661 2.237a.531.531 0 01.678 0 11.947 11.947 0 007.078 2.749.5.5 0 01.479.425c.069.52.104 1.05.104 1.59 0 5.162-3.26 9.563-7.834 11.256a.48.48 0 01-.332 0C5.26 16.564 2 12.163 2 7c0-.538.035-1.069.104-1.589a.5.5 0 01.48-.425 11.947 11.947 0 007.077-2.75z"
              clipRule="evenodd"
            />
          </svg>
          <span>{loadingRole === 'admin' ? 'Signing in...' : 'Test Admin'}</span>
        </button>
      </div>
    </div>
  );
}
