import { Outlet } from 'react-router-dom';

export function GuestOnlyRoute() {
  return <Outlet />;
}

export function RequireAuthRoute() {
  return <Outlet />;
}

export function RequireAdminRoute() {
  return <Outlet />;
}
