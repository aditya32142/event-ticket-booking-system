import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { listMyBookings } from '../../api/bookingsApi';
import { listUpcomingEvents } from '../../api/eventsApi';
import { listMyFollows } from '../../api/followsApi';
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

  const followsQuery = useQuery({
    queryKey: ['follows'],
    queryFn: listMyFollows,
    enabled: Boolean(user),
  });

  const bookings = bookingsQuery.data ?? [];
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const totalTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpent = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);
  const upcomingEventsCount = eventsQuery.data?.length ?? 0;
  const followedCount =
    (followsQuery.data?.eventIds.length ?? 0) + (followsQuery.data?.organizers.length ?? 0);

  const initials = (user?.name ?? 'User')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            My Account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your profile details, active passes, and quick shortcuts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/explore"
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:from-violet-500 hover:to-indigo-500 transition-all"
          >
            Explore Events
          </Link>
          <Link
            to="/bookings"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            My Bookings
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Clean Profile Card */}
        <section
          aria-label="Account profile details"
          className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col justify-between overflow-hidden"
        >
          <div className="bg-gradient-to-r from-white via-violet-50/55 to-indigo-50/75 border-b border-slate-100 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 text-xl font-extrabold text-white shadow-sm">
                {initials}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-extrabold text-slate-900 leading-tight truncate">
                    {user?.name}
                  </h2>
                  <Badge tone={user?.role === 'admin' ? 'indigo' : 'slate'}>
                    {user?.role === 'admin' ? 'Administrator Account' : 'Customer Account'}
                  </Badge>
                </div>
                <p className="text-sm text-slate-600">
                  Signed-in Eventix profile &amp; reservation summary
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5 flex-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Full Name
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900">{user?.name}</p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Email Address
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900 break-all">{user?.email}</p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Account Role
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900 capitalize">{user?.role}</p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Active Tickets Held
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900">
                  {bookingsQuery.isLoading
                    ? '—'
                    : `${totalTickets} ${totalTickets === 1 ? 'pass' : 'passes'}`}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Confirmed Spend
                </p>
                <p className="mt-1.5 text-sm font-bold text-violet-700">
                  {bookingsQuery.isLoading ? '—' : formatInrNumeric(totalSpent)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Followed Events &amp; Organizers
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900">
                  {followsQuery.isLoading ? '—' : `${followedCount} followed`}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Activity & Quick Shortcuts (Right Column) */}
        <div className="flex flex-col gap-6">
          <section
            aria-label="Activity summary"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Activity Overview
            </h3>
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-violet-50/80 border border-violet-100 p-3">
                <p className="text-xl font-extrabold text-violet-700">
                  {bookingsQuery.isLoading ? '—' : bookings.length}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Bookings</p>
              </div>
              <div className="rounded-xl bg-emerald-50/80 border border-emerald-100 p-3">
                <p className="text-xl font-extrabold text-emerald-700">
                  {bookingsQuery.isLoading ? '—' : confirmedBookings.length}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Confirmed</p>
              </div>
              <div className="rounded-xl bg-indigo-50/80 border border-indigo-100 p-3">
                <p className="text-xl font-extrabold text-indigo-700">
                  {eventsQuery.isLoading ? '—' : upcomingEventsCount}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Live Events</p>
              </div>
            </div>
          </section>

          <section
            aria-label="Quick shortcuts"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 flex-1"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Quick Shortcuts
            </h3>
            <div className="grid grid-cols-1 gap-2.5">
              <Link
                to="/explore"
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-violet-300 hover:bg-violet-50/40 transition-colors"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">Explore Events</p>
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
                  <p className="text-xs text-slate-500">View QR passes, PDFs &amp; cancellations</p>
                </div>
                <span className="text-violet-600 font-bold">→</span>
              </Link>
              <Link
                to="/faq"
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-violet-300 hover:bg-violet-50/40 transition-colors"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">Help &amp; FAQ</p>
                  <p className="text-xs text-slate-500">Answers on tickets, refunds &amp; access</p>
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
                    <p className="text-xs text-indigo-600">Manage events, seats &amp; QR check-in</p>
                  </div>
                  <span className="text-indigo-700 font-bold">→</span>
                </Link>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
