import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { listUpcomingEvents } from '../api/eventsApi';
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notificationsApi';
import type { EventCategory } from '../api/types';
import { useAuth } from '../features/auth/AuthContext';
import { useCategories } from '../features/categories/useCategories';
import { formatLocalDateTime } from '../lib/dates';
import { getDisplayName } from '../lib/displayName';
import { BrandLogo } from './BrandLogo';
import { Button } from './Button';
import { Footer } from './Footer';
import { ServerWakeBanner } from './ServerWakeBanner';

function getNavCategoryLabel(slug: string, name: string): string {
  if (slug === 'concert') return 'Concerts';
  if (slug === 'conference') return 'Conferences';
  return name;
}

function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return (parts[0]?.[0] ?? 'U').toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

export function PortalLayout({ children }: { children: ReactNode }) {
  const { user, logout, isWakingServer } = useAuth();
  const { categories: activeCategories } = useCategories();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [openCategory, setOpenCategory] = useState<EventCategory | null>(null);

  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const notifMenuRef = useRef<HTMLDivElement | null>(null);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);

  const upcomingEventsQuery = useQuery({
    queryKey: ['events', 'upcoming'],
    queryFn: listUpcomingEvents,
    enabled: Boolean(user),
  });

  const navCategories = useMemo(
    () =>
      activeCategories.map((c) => ({
        value: c.slug,
        label: getNavCategoryLabel(c.slug, c.name),
      })),
    [activeCategories],
  );

  const eventsByCategory = useMemo(() => {
    const grouped: Record<string, typeof upcomingEventsQuery.data> = {};
    for (const c of navCategories) {
      grouped[c.value] = [];
    }
    for (const evt of upcomingEventsQuery.data ?? []) {
      const list = grouped[evt.category] ?? [];
      list.push(evt);
      grouped[evt.category] = list;
    }
    return grouped;
  }, [upcomingEventsQuery.data, navCategories]);

  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: listMyNotifications,
    enabled: Boolean(user),
    refetchInterval: 60_000,
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node;
      if (accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setAccountMenuOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(target)) {
        setOpenCategory(null);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
        setNotifOpen(false);
        setOpenCategory(null);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    setNotifOpen(false);
    logout();
    void navigate('/login');
  };

  const notifications = notificationsQuery.data?.notifications ?? [];
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
  const displayName = getDisplayName(user);
  const isAdmin = user?.role === 'admin';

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

          {!isAdmin && (
            <nav
              ref={categoryMenuRef}
              aria-label="Event categories navigation"
              className="hidden lg:flex items-center gap-1 text-sm font-medium text-slate-600"
            >
              {navCategories.map((cat) => {
                const items = eventsByCategory[cat.value] ?? [];
                const isOpen = openCategory === cat.value;
                return (
                  <div key={cat.value} className="relative">
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setNotifOpen(false);
                        setAccountMenuOpen(false);
                        setOpenCategory((prev) => (prev === cat.value ? null : cat.value));
                      }}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                        isOpen
                          ? 'bg-violet-50 text-violet-700 font-semibold'
                          : 'hover:bg-violet-50 hover:text-violet-700'
                      }`}
                    >
                      <span>{cat.label}</span>
                      <svg className="h-3.5 w-3.5 opacity-70" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path
                          fillRule="evenodd"
                          d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>

                    {isOpen && (
                      <div
                        role="menu"
                        aria-label={`${cat.label} events`}
                        className="absolute left-0 top-full mt-2 w-72 rounded-2xl border border-slate-200 bg-white shadow-xl z-40 overflow-hidden"
                      >
                        <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                            {cat.label}
                          </span>
                          <Link
                            to={`/explore?category=${cat.value}`}
                            onClick={() => setOpenCategory(null)}
                            className="text-xs font-semibold text-violet-700 hover:text-violet-800"
                          >
                            View all →
                          </Link>
                        </div>
                        <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                          {items.length === 0 ? (
                            <div className="px-4 py-4 text-xs text-slate-500">
                              No upcoming {cat.label.toLowerCase()} scheduled right now.
                            </div>
                          ) : (
                            items.map((evt) => (
                              <button
                                key={evt.id}
                                type="button"
                                onClick={() => {
                                  setOpenCategory(null);
                                  void navigate(`/explore?category=${cat.value}&eventId=${evt.id}`);
                                }}
                                className="w-full text-left px-4 py-2.5 hover:bg-violet-50/50 transition-colors cursor-pointer"
                              >
                                <p className="text-xs font-bold text-slate-900 truncate">{evt.name}</p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {evt.venue} · {formatLocalDateTime(evt.dateTime)}
                                </p>
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Highlighted Explore Events CTA right before Notification Bell (customers only) */}
            {!isAdmin && (
              <Link
                to="/explore"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:from-violet-500 hover:to-indigo-500 transition-all"
              >
                Explore Events
              </Link>
            )}

            {/* Notification Bell Dropdown */}
            {user && (
              <div className="relative" ref={notifMenuRef}>
                <button
                  type="button"
                  aria-label="Notifications"
                  aria-haspopup="menu"
                  aria-expanded={notifOpen}
                  onClick={() => {
                    setAccountMenuOpen(false);
                    setNotifOpen((o) => !o);
                  }}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-violet-50 hover:text-violet-700 transition-colors cursor-pointer"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                  </svg>
                  {unreadCount > 0 && (
                    <span
                      aria-label={`${unreadCount} unread notifications`}
                      className="absolute -top-0.5 -right-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white shadow-xs"
                    >
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    role="menu"
                    aria-label="Notification center"
                    className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-xl z-40 overflow-hidden"
                  >
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/70">
                      <span className="text-sm font-bold text-slate-900">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => markAllMutation.mutate()}
                          className="text-xs font-semibold text-violet-700 hover:text-violet-800 cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notificationsQuery.isLoading && (
                        <div className="p-4 text-xs text-slate-500">Loading notifications...</div>
                      )}
                      {notificationsQuery.isSuccess && notifications.length === 0 && (
                        <div className="p-6 text-center text-xs text-slate-500">
                          {isAdmin
                            ? 'No admin alerts yet. Event changes, seat layout updates, and customer booking activity appear here.'
                            : 'No notifications yet. Booking confirmations, cancellations, and followed event updates appear here.'}
                        </div>
                      )}
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.isRead) markReadMutation.mutate(n.id);
                          }}
                          className={`w-full text-left px-4 py-3 transition-colors hover:bg-slate-50 cursor-pointer flex items-start gap-2.5 ${
                            n.isRead ? 'bg-white' : 'bg-violet-50/45'
                          }`}
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              n.isRead ? 'bg-slate-300' : 'bg-violet-600'
                            }`}
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="text-xs font-bold text-slate-900">{n.title}</p>
                            <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                            <p className="text-[10px] text-slate-400 pt-0.5">
                              {formatLocalDateTime(n.createdAt)}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User Account Menu */}
            {user && (
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                  onClick={() => {
                    setNotifOpen(false);
                    setAccountMenuOpen((o) => !o);
                  }}
                  className="flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50/70 pl-1.5 pr-3 py-1 hover:bg-violet-100/80 transition-colors cursor-pointer"
                >
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-xs font-bold text-white overflow-hidden">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                    ) : (
                      getInitials(displayName)
                    )}
                  </span>
                  <span className="text-sm font-semibold text-slate-800">{displayName}</span>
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
                      <p className="text-xs font-bold text-slate-900 truncate">{displayName}</p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>
                    {isAdmin ? (
                      <>
                        <Link
                          to="/admin"
                          onClick={() => setAccountMenuOpen(false)}
                          className="block rounded-xl px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                        >
                          Event Management
                        </Link>
                        <Link
                          to="/admin/bookings"
                          onClick={() => setAccountMenuOpen(false)}
                          className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                        >
                          Booking Management
                        </Link>
                        <Link
                          to="/admin/customers"
                          onClick={() => setAccountMenuOpen(false)}
                          className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                        >
                          Customer Management
                        </Link>
                        <Link
                          to="/account"
                          onClick={() => setAccountMenuOpen(false)}
                          className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                        >
                          Profile
                        </Link>
                      </>
                    ) : (
                      <>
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
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Portal Body: Sticky Collapsible Left Sidebar + Main Content */}
      <div className="flex-1 flex">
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
                  {isAdmin ? 'Admin Portal' : 'Main'}
                </p>
              )}
              {isAdmin ? (
                <nav aria-label="Main navigation" className="space-y-1">
                  <NavLink to="/" end className={navLinkClass} title="Admin Dashboard">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                    </svg>
                    {!sidebarCollapsed && <span>Admin Dashboard</span>}
                  </NavLink>

                  <NavLink to="/admin" end className={navLinkClass} title="Event Management">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                    </svg>
                    {!sidebarCollapsed && <span>Event Management</span>}
                  </NavLink>

                  <NavLink to="/admin/categories" className={navLinkClass} title="Categories">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                    {!sidebarCollapsed && <span>Categories</span>}
                  </NavLink>

                  <NavLink to="/admin/bookings" className={navLinkClass} title="Booking Management">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 100 4v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2a2 2 0 100-4V6z" />
                    </svg>
                    {!sidebarCollapsed && <span>Booking Management</span>}
                  </NavLink>

                  <NavLink to="/admin/customers" className={navLinkClass} title="Customer Management">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                    </svg>
                    {!sidebarCollapsed && <span>Customer Management</span>}
                  </NavLink>

                  <NavLink to="/account" className={navLinkClass} title="Profile">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    {!sidebarCollapsed && <span>Profile</span>}
                  </NavLink>
                </nav>
              ) : (
                <nav aria-label="Main navigation" className="space-y-1">
                  <NavLink to="/" end className={navLinkClass} title="Dashboard">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                    </svg>
                    {!sidebarCollapsed && <span>Dashboard</span>}
                  </NavLink>

                  <NavLink to="/explore" className={navLinkClass} title="Explore Events">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                    </svg>
                    {!sidebarCollapsed && <span>Explore Events</span>}
                  </NavLink>

                  <NavLink to="/bookings" className={navLinkClass} title="My Bookings">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 100 4v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2a2 2 0 100-4V6z" />
                    </svg>
                    {!sidebarCollapsed && <span>My Bookings</span>}
                  </NavLink>

                  <NavLink to="/faq" className={navLinkClass} title="FAQ">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                    </svg>
                    {!sidebarCollapsed && <span>FAQ</span>}
                  </NavLink>

                  <NavLink to="/info/support" className={navLinkClass} title="Help & Support">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                    </svg>
                    {!sidebarCollapsed && <span>Help &amp; Support</span>}
                  </NavLink>

                  <NavLink to="/account" className={navLinkClass} title="My Account">
                    <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    {!sidebarCollapsed && <span>My Account</span>}
                  </NavLink>
                </nav>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <Button
              variant="danger"
              fullWidth
              onClick={handleLogout}
              className={sidebarCollapsed ? 'px-2' : ''}
            >
              {sidebarCollapsed ? 'Exit' : 'Logout'}
            </Button>
          </div>
        </aside>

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

                {isAdmin ? (
                  <nav className="space-y-1">
                    <NavLink to="/" end className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      Admin Dashboard
                    </NavLink>
                    <NavLink to="/admin" end className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      Event Management
                    </NavLink>
                    <NavLink to="/admin/bookings" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      Booking Management
                    </NavLink>
                    <NavLink to="/admin/customers" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      Customer Management
                    </NavLink>
                    <NavLink to="/account" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      Profile
                    </NavLink>
                  </nav>
                ) : (
                  <nav className="space-y-1">
                    <NavLink to="/" end className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      Dashboard
                    </NavLink>
                    <NavLink to="/explore" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      Explore Events
                    </NavLink>
                    <NavLink to="/bookings" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      My Bookings
                    </NavLink>
                    <NavLink to="/faq" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      FAQ
                    </NavLink>
                    <NavLink to="/info/support" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      Help &amp; Support
                    </NavLink>
                    <NavLink to="/account" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                      My Account
                    </NavLink>
                  </nav>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{displayName}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                </div>
                <Button variant="danger" onClick={handleLogout}>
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
