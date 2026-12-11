import { Navigate, Outlet } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { ServerWakeBanner } from '../../components/ServerWakeBanner';
import { useAuth } from './AuthContext';

export function GuestOnlyRoute() {
  const { user } = useAuth();
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

export function RequireAuthRoute() {
  const { user, isWakingServer } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <ServerWakeBanner visible={isWakingServer} />
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}

export function RequireAdminRoute() {
  const { user } = useAuth();
  if (!user || user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
