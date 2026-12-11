import { Link, Route, Routes } from 'react-router-dom';
import { AdminPage } from './features/admin/AdminPage';
import { GuestOnlyRoute, RequireAdminRoute, RequireAuthRoute } from './features/auth/Guards';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { MyBookingsPage } from './features/bookings/MyBookingsPage';
import { DashboardPage } from './features/events/DashboardPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuthRoute />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/bookings" element={<MyBookingsPage />} />
        <Route element={<RequireAdminRoute />}>
          <Route path="/admin" element={<AdminPage />} />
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
