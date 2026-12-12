import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { PortalLayout } from './components/PortalLayout';
import { AccountPage } from './features/account/AccountPage';
import { AdminBookingsPage } from './features/admin/AdminBookingsPage';
import { AdminCategoriesPage } from './features/admin/AdminCategoriesPage';
import { AdminCustomersPage } from './features/admin/AdminCustomersPage';
import { AdminDashboardPage } from './features/admin/AdminDashboardPage';
import { AdminPage } from './features/admin/AdminPage';
import { useAuth } from './features/auth/AuthContext';
import { GuestOnlyRoute, RequireAdminRoute, RequireAuthRoute } from './features/auth/Guards';
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';
import { MyBookingsPage } from './features/bookings/MyBookingsPage';
import { PublicPassPage } from './features/bookings/PublicPassPage';
import { DashboardPage } from './features/events/DashboardPage';
import { ExploreEventsPage } from './features/events/ExploreEventsPage';
import { PublicHomePage } from './features/home/PublicHomePage';
import { FaqPage } from './features/info/FaqPage';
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
      {user.role === 'admin' ? <AdminDashboardPage /> : <DashboardPage />}
    </PortalLayout>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRoute />} />
      <Route path="/faq" element={<FaqPage />} />
      <Route path="/info/:slug" element={<InfoPage />} />
      <Route path="/pass/:ticketCode" element={<PublicPassPage />} />
      <Route element={<GuestOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>
      <Route element={<RequireAuthRoute />}>
        <Route path="/explore" element={<ExploreEventsPage />} />
        <Route path="/bookings" element={<MyBookingsPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route element={<RequireAdminRoute />}>
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/categories" element={<AdminCategoriesPage />} />
          <Route path="/admin/bookings" element={<AdminBookingsPage />} />
          <Route path="/admin/customers" element={<AdminCustomersPage />} />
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
