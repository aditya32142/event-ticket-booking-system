import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { PortalLayout } from './components/PortalLayout';
import { AccountPage } from './features/account/AccountPage';
import { AdminPage } from './features/admin/AdminPage';
import { useAuth } from './features/auth/AuthContext';
import { GuestOnlyRoute, RequireAdminRoute, RequireAuthRoute } from './features/auth/Guards';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { MyBookingsPage } from './features/bookings/MyBookingsPage';
import { DashboardPage } from './features/events/DashboardPage';
import { PublicHomePage } from './features/home/PublicHomePage';
import { InfoPage } from './features/info/InfoPage';

function HomeRoute() {
  const { user, sessionExpired } = useAuth();
  if (!user) {
    if (sessionExpired) {
      return <Navigate to="/login" replace />;
    }
    return <PublicHomePage />;
  }
  return (
    <PortalLayout>
      <DashboardPage />
    </PortalLayout>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRoute />} />
      <Route path="/info/:slug" element={<InfoPage />} />
      <Route element={<GuestOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuthRoute />}>
        <Route path="/bookings" element={<MyBookingsPage />} />
        <Route path="/account" element={<AccountPage />} />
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
