import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { ServerWakeBanner } from './components/ServerWakeBanner';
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
  const { user, sessionExpired, isWakingServer } = useAuth();
  if (!user) {
    if (sessionExpired) {
      return <Navigate to="/login" replace />;
    }
    return <PublicHomePage />;
  }
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <ServerWakeBanner visible={isWakingServer} />
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <DashboardPage />
      </main>
    </div>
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
