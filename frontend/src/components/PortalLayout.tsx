import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { BrandLogo } from './BrandLogo';
import { Button } from './Button';
import { Footer } from './Footer';
import { ServerWakeBanner } from './ServerWakeBanner';

function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return (parts[0]?.[0] ?? 'U').toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

export function PortalLayout({ children }: { children: ReactNode }) {
  const { user, logout, isWakingServer } = useAuth();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    if (accountMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [accountMenuOpen]);

  const handleLogout = () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    logout();
    void navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors duration-150 ${
      isActive
        ? 'bg-gradient-to-r from-violet-50 to-indigo-50 text-violet-700 border border-violet-200/80 shadow-2xs'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <ServerWakeBanner visible={isWakingServer} />

      {/* Top Portal Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Toggle mobile sidebar"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <button
              type="button"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden lg:inline-flex rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h10M4 18h16" />
              </svg>
            </button>

            <BrandLogo
              to="/"
              subtitle={user?.role === 'admin' ? 'Admin Portal' : 'Customer Portal'}
            />
          </div>

          <div className="hidden md:flex items-center gap-1 text-sm font-medium text-slate-600">
            <Link to="/" className="px-3 py-1.5 rounded-lg hover:bg-violet-50 hover:text-violet-700 transition-colors">
              Explore Events
            </Link>
            <Link to="/info/support" className="px-3 py-1.5 rounded-lg hover:bg-violet-50 hover:text-violet-700 transition-colors">
              Support
            </Link>
          </div>

          <div className="flex items-center gap-3 relative" ref={accountMenuRef}>
            {user && (
              <>
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50/70 pl-1.5 pr-3 py-1 hover:bg-violet-100/80 transition-colors cursor-pointer"
                >
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-xs font-bold text-white">
                    {getInitials(user.name)}
                  </span>
                  <span className="text-sm font-semibold text-slate-800">{user.name}</span>
                  {user.role === 'admin' && (
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                      Admin
                    </span>
                  )}
                  <svg className="h-4 w-4 text-slate-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg z-40"
                  >
                    <div className="px-3 py-2 border-b border-slate-100 mb-1">
                      <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>
                    <Link
                      to="/account"
                      onClick={() => setAccountMenuOpen(false)}
                      className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                    >
                      My Account
                    </Link>
                    <Link
                      to="/bookings"
                      onClick={() => setAccountMenuOpen(false)}
                      className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                    >
                      My Bookings
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountMenuOpen(false)}
                        className="block rounded-xl px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                      >
                        Admin Console
                      </Link>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      {/* Portal Body: Sticky Collapsible Left Sidebar + Main Content */}
      <div className="flex-1 flex">
        {/* Desktop Sticky Collapsible Sidebar (fixed footer always accessible without scrolling) */}
        <aside
          aria-label="Portal sidebar"
          className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 bg-white sticky top-16 h-[calc(100vh-4rem)] transition-all duration-200 ${
            sidebarCollapsed ? 'w-20 px-3 py-5' : 'w-64 px-4 py-6'
          }`}
        >
          <div className="flex-1 space-y-6 overflow-y-auto">
            <div>
              {!sidebarCollapsed && (
                <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Main
                </p>
              )}
              <nav aria-label="Main navigation" className="space-y-1">
                <NavLink to="/" end className={navLinkClass} title="Dashboard">
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                  </svg>
                  {!sidebarCollapsed && <span>Dashboard</span>}
                </NavLink>

                <NavLink to="/bookings" className={navLinkClass} title="My Bookings">
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 100 4v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2a2 2 0 100-4V6z" />
                  </svg>
                  {!sidebarCollapsed && <span>My Bookings</span>}
                </NavLink>

                <NavLink to="/account" className={navLinkClass} title="My Account">
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                  </svg>
                  {!sidebarCollapsed && <span>My Account</span>}
                </NavLink>
              </nav>
            </div>

            {user?.role === 'admin' && (
              <div>
                {!sidebarCollapsed && (
                  <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Management
                  </p>
                )}
                <nav aria-label="Admin navigation" className="space-y-1">
                  <NavLink to="/admin" className={navLinkClass} title="Admin Console">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                    </svg>
                    {!sidebarCollapsed && <span>Admin Console</span>}
                  </NavLink>
                </nav>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <Button
              variant="secondary"
              fullWidth
              onClick={handleLogout}
              className={sidebarCollapsed ? 'px-2' : ''}
            >
              {sidebarCollapsed ? 'Exit' : 'Logout'}
            </Button>
          </div>
        </aside>

        {/* Mobile Drawer Overlay */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 flex">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-50 w-72 max-w-[85vw] bg-white h-full p-5 shadow-xl flex flex-col justify-between">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <BrandLogo to="/" />
                  <button
                    type="button"
                    aria-label="Close mobile menu"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    ✕
                  </button>
                </div>

                <nav className="space-y-1">
                  <NavLink to="/" end className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                    Dashboard
                  </NavLink>
                  <NavLink to="/bookings" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                    My Bookings
                  </NavLink>
                  <NavLink to="/account" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                    My Account
                  </NavLink>
                  <NavLink to="/info/support" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                    Support
                  </NavLink>
                  {user?.role === 'admin' && (
                    <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      Admin Console
                    </NavLink>
                  )}
                </nav>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{user?.name}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                </div>
                <Button variant="secondary" onClick={handleLogout}>
                  Sign out
                </Button>
              </div>
            </aside>
          </div>
        )}

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      <Footer />
    </div>
  );
}
