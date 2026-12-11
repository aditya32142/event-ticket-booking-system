import { useQuery } from '@tanstack/react-query';
import { Link, Route, Routes } from 'react-router-dom';
import { listUpcomingEvents } from './api/eventsApi';
import { GuestOnlyRoute, RequireAdminRoute, RequireAuthRoute } from './features/auth/Guards';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';

function DashboardPlaceholder() {
  useQuery({ queryKey: ['events'], queryFn: listUpcomingEvents });
  return <div>Dashboard</div>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuthRoute />}>
        <Route path="/" element={<DashboardPlaceholder />} />
        <Route path="/bookings" element={<div>My Bookings</div>} />
        <Route element={<RequireAdminRoute />}>
          <Route path="/admin" element={<div>Admin Console</div>} />
        </Route>
      </Route>
      <Route
        path="*"
        element={
          <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
            <h1 className="text-2xl font-bold text-slate-900">Page not found</h1>
            <Link to="/" className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
              Back to dashboard
            </Link>
          </div>
        }
      />
    </Routes>
  );
}
