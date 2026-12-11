import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { Button } from './Button';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-lg text-sm font-semibold transition-colors duration-150 ${
      isActive
        ? 'text-indigo-700 bg-indigo-50'
        : 'text-slate-700 hover:text-indigo-600 hover:bg-slate-100'
    }`;

  const handleLogout = () => {
    logout();
    void navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
        <NavLink to="/" className="flex items-center gap-2.5 text-indigo-700 font-extrabold text-lg">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-indigo-600 bg-indigo-50">
            <svg className="h-5 w-5 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4V8z" />
              <path d="M9 6v12" strokeDasharray="2 2" />
            </svg>
          </span>
          <span className="tracking-tight">EVENTIX</span>
        </NavLink>

        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-2">
          <NavLink to="/" end className={linkClass}>
            Events
          </NavLink>
          <NavLink to="/bookings" className={linkClass}>
            My Bookings
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user && (
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-slate-800">{user.name}</span>
              {user.role === 'admin' && (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  Admin
                </span>
              )}
            </div>
          )}
          <Button variant="secondary" onClick={handleLogout}>
            Logout
          </Button>
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-2">
          <NavLink to="/" end className={linkClass} onClick={() => setMenuOpen(false)}>
            Events
          </NavLink>
          <NavLink to="/bookings" className={linkClass} onClick={() => setMenuOpen(false)}>
            My Bookings
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={linkClass} onClick={() => setMenuOpen(false)}>
              Admin
            </NavLink>
          )}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800">{user?.name}</span>
            <Button variant="secondary" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
