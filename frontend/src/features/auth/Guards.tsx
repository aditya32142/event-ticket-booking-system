import { Navigate, Outlet } from 'react-router-dom';
import { PortalLayout } from '../../components/PortalLayout';
import { useAuth } from './AuthContext';

export function GuestOnlyRoute() {
  const { user } = useAuth();
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

export function RequireAuthRoute() {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return (
    <PortalLayout>
      <Outlet />
    </PortalLayout>
  );
}

export function RequireAdminRoute() {
  const { user } = useAuth();
  if (!user || user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
