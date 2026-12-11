import { Route, Routes } from 'react-router-dom';
import { GuestOnlyRoute, RequireAdminRoute, RequireAuthRoute } from './features/auth/Guards';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuthRoute />}>
        <Route path="/" element={<div>Dashboard</div>} />
        <Route path="/bookings" element={<div>My Bookings</div>} />
        <Route element={<RequireAdminRoute />}>
          <Route path="/admin" element={<div>Admin Console</div>} />
        </Route>
      </Route>
      <Route path="*" element={<div>Page not found</div>} />
    </Routes>
  );
}
