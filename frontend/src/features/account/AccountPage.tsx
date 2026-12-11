import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { listMyBookings } from '../../api/bookingsApi';
import { listUpcomingEvents } from '../../api/eventsApi';
import { Badge } from '../../components/Badge';
import { formatInrNumeric } from '../../lib/money';
import { useAuth } from '../auth/AuthContext';

export function AccountPage() {
  const { user } = useAuth();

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
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          My Account
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review your profile details, activity summary, and booking shortcuts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Profile Card (clean spacing — avatar & name never overlap banner) */}
        <div className="lg:col-span-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="h-24 bg-gradient-to-r from-[#23124d] via-violet-800 to-indigo-700" />

          <div className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 -mt-10 mb-6">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-violet-600 to-indigo-700 text-2xl font-extrabold text-white shadow-md">
                {initials}
              </div>
              <div className="sm:pt-10 space-y-1">
                <h2 className="text-xl font-extrabold text-slate-900 leading-tight">{user?.name}</h2>
                <div className="flex items-center gap-2">
                  <Badge tone={user?.role === 'admin' ? 'indigo' : 'slate'}>
                    {user?.role === 'admin' ? 'Administrator Account' : 'Customer Account'}
                  </Badge>
                </div>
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
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {bookingsQuery.isLoading ? '—' : `${totalTickets} ${totalTickets === 1 ? 'pass' : 'passes'}`}
                </p>
              </div>
            </div>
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
                <p className="text-xl font-extrabold text-violet-700">
                  {bookingsQuery.isLoading ? '—' : bookings.length}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Bookings</p>
              </div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3">
                <p className="text-xl font-extrabold text-emerald-700">
                  {bookingsQuery.isLoading ? '—' : confirmedBookings.length}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Confirmed</p>
              </div>
              <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-3">
                <p className="text-xl font-extrabold text-indigo-700">
                  {eventsQuery.isLoading ? '—' : upcomingEventsCount}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Live Events</p>
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Confirmed Spend</span>
              <span className="text-sm font-extrabold text-slate-900">
                {bookingsQuery.isLoading ? '—' : formatInrNumeric(totalSpent)}
              </span>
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
