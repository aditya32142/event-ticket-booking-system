import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginAsDemo } from '../../api/authApi';
import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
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
    <div className="grid grid-cols-2 gap-2.5">
      <Button
        type="button"
        variant="secondary"
        disabled={loadingRole !== null}
        onClick={() => void handleDemo('user')}
        className="w-full py-2 text-xs"
      >
        {loadingRole === 'user' ? 'Signing in...' : 'Test Customer'}
      </Button>
      <Button
        type="button"
        variant="secondary"
        disabled={loadingRole !== null}
        onClick={() => void handleDemo('admin')}
        className="w-full py-2 text-xs"
      >
        {loadingRole === 'admin' ? 'Signing in...' : 'Test Admin'}
      </Button>
    </div>
  );
}
