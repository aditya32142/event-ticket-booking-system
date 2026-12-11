import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { listMyBookings } from '../../api/bookingsApi';
import { listUpcomingEvents } from '../../api/eventsApi';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { formatInr } from '../../lib/money';
import { useAuth } from '../auth/AuthContext';

export function AccountPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const bookingsQuery = useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: listMyBookings,
  });

  const eventsQuery = useQuery({
    queryKey: ['events', 'upcoming'],
    queryFn: listUpcomingEvents,
  });

  const bookings = bookingsQuery.data ?? [];
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const totalTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpent = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);
  const upcomingEventsCount = eventsQuery.data?.length ?? 0;

  const initials = (user?.name ?? 'User')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            My Account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your profile summary, booking statistics, and active session details.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            logout();
            void navigate('/login');
          }}
        >
          Sign out of session
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card (Left 2 columns) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="h-32 bg-gradient-to-r from-[#1e1040] via-violet-800 to-indigo-600 px-6 py-4 flex justify-end items-start">
              <span className="inline-flex items-center rounded-full bg-white/15 border border-white/25 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-xs">
                {user?.role === 'admin' ? 'Administrator Account' : 'Verified Member'}
              </span>
            </div>

            <div className="px-6 pb-6">
              <div className="-mt-10 flex items-end gap-4 mb-5">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-violet-600 to-indigo-700 text-2xl font-extrabold text-white shadow-md">
                  {initials}
                </div>
                <div className="pb-1">
                  <h2 className="text-xl font-extrabold text-slate-900">{user?.name}</h2>
                  <Badge tone={user?.role === 'admin' ? 'indigo' : 'emerald'}>
                    {user?.role === 'admin' ? 'Eventix Admin' : 'Eventix Customer'}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Full Name
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{user?.name}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Email Address
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900 break-all">{user?.email}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Account Role
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900 capitalize">{user?.role}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Active Tickets Held
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{totalTickets} passes</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-indigo-900/20 bg-gradient-to-r from-[#171130] to-[#291b5c] p-6 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm">
            <div>
              <h3 className="text-base font-bold">Protected Booking Guarantee</h3>
              <p className="mt-1 text-xs sm:text-sm text-violet-200 max-w-xl">
                Every ticket purchase executes atomically inside PostgreSQL with zero overselling,
                and confirmed upcoming passes can be cancelled anytime before showtime.
              </p>
            </div>
            <Link
              to="/info/how-it-works"
              className="shrink-0 inline-flex items-center rounded-xl bg-white/15 border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
            >
              Learn more →
            </Link>
          </div>
        </div>

        {/* Activity & Quick Services (Right Column) */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Activity Overview
            </h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-violet-50 border border-violet-100 p-3">
                <p className="text-xl font-extrabold text-violet-700">{bookings.length}</p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Bookings</p>
              </div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3">
                <p className="text-xl font-extrabold text-emerald-700">
                  {confirmedBookings.length}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Confirmed</p>
              </div>
              <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-3">
                <p className="text-xl font-extrabold text-indigo-700">{upcomingEventsCount}</p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Live Events</p>
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Confirmed Spend</span>
              <span className="text-sm font-extrabold text-slate-900">{formatInr(totalSpent)}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Quick Shortcuts
            </h3>
            <div className="grid grid-cols-1 gap-2.5">
              <Link
                to="/"
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-violet-300 hover:bg-violet-50/40 transition-colors"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">Dashboard &amp; Events</p>
                  <p className="text-xs text-slate-500">Browse live concerts, talks &amp; shows</p>
                </div>
                <span className="text-violet-600 font-bold">→</span>
              </Link>
              <Link
                to="/bookings"
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-violet-300 hover:bg-violet-50/40 transition-colors"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">My Bookings</p>
                  <p className="text-xs text-slate-500">Inspect passes or cancel before start</p>
                </div>
                <span className="text-violet-600 font-bold">→</span>
              </Link>
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 hover:bg-indigo-50 transition-colors"
                >
                  <div>
                    <p className="text-sm font-bold text-indigo-900">Admin Console</p>
                    <p className="text-xs text-indigo-600">Create events and add seat capacity</p>
                  </div>
                  <span className="text-indigo-700 font-bold">→</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
