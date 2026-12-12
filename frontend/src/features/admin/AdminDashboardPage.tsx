import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getAdminOverview } from '../../api/adminApi';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { ErrorState } from '../../components/ErrorState';
import { formatLocalDateTime } from '../../lib/dates';
import { formatInrNumeric } from '../../lib/money';
import { useAuth } from '../auth/AuthContext';
import { TicketCheckInDialog } from './TicketCheckInDialog';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [checkInOpen, setCheckInOpen] = useState(false);

  const overviewQuery = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: getAdminOverview,
  });

  const metrics = overviewQuery.data?.metrics;
  const recentBookings = overviewQuery.data?.recentBookings ?? [];

  return (
    <div className="space-y-8">
      {/* Admin Welcome Header */}
      <section className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-white via-indigo-50/45 to-violet-50/75 p-6 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center rounded-full bg-indigo-100 border border-indigo-200 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
            Admin Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Welcome back, {user?.name ?? 'Admin'}!
          </h1>
          <p className="text-sm text-slate-600">
            Monitor events, seat inventory, confirmed bookings, registered customers, and revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Button type="button" variant="secondary" onClick={() => setCheckInOpen(true)}>
            Verify Ticket / QR
          </Button>
          <Link
            to="/admin"
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:from-violet-500 hover:to-indigo-500 transition-all"
          >
            Event Management
          </Link>
        </div>
      </section>

      {overviewQuery.isError && (
        <ErrorState
          message={
            overviewQuery.error instanceof Error
              ? overviewQuery.error.message
              : 'Failed to load administrative overview'
          }
          onRetry={() => void overviewQuery.refetch()}
        />
      )}

      {/* Administrative KPIs */}
      <section aria-label="Administrative metrics" className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Events
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {overviewQuery.isLoading ? '—' : (metrics?.totalEvents ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">All scheduled &amp; past events</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Upcoming Events
          </p>
          <p className="mt-2 text-2xl font-extrabold text-indigo-700">
            {overviewQuery.isLoading ? '—' : (metrics?.upcomingEvents ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active bookable listings</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Bookings
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {overviewQuery.isLoading ? '—' : (metrics?.totalBookings ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">All reservations created</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Confirmed Bookings
          </p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700">
            {overviewQuery.isLoading ? '—' : (metrics?.confirmedBookings ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active non-cancelled orders</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Registered Customers
          </p>
          <p className="mt-2 text-2xl font-extrabold text-violet-700">
            {overviewQuery.isLoading ? '—' : (metrics?.registeredCustomers ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Customer accounts on platform</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Confirmed Revenue
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {overviewQuery.isLoading ? '—' : formatInrNumeric(metrics?.revenue ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Total from confirmed bookings</p>
        </div>
      </section>

      {/* Quick Admin Navigation + Recent Bookings */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Recent Bookings</h2>
            <Link
              to="/admin/bookings"
              className="text-xs font-semibold text-violet-700 hover:text-violet-800"
            >
              View all bookings →
            </Link>
          </div>

          {recentBookings.length === 0 ? (
            <p className="text-sm text-slate-500">No bookings recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentBookings.map((b) => (
                <div
                  key={b.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-violet-700">
                        {b.ticketCode}
                      </span>
                      <Badge tone={b.status === 'confirmed' ? 'emerald' : 'slate'}>
                        {b.status}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                      {b.event.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {b.customer.name} ({b.customer.email}) · {b.tickets}{' '}
                      {b.tickets === 1 ? 'ticket' : 'tickets'} · {formatLocalDateTime(b.bookedAt)}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-slate-900 shrink-0">
                    {formatInrNumeric(b.totalPrice)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">Portal Shortcuts</h2>
          <div className="space-y-2.5">
            <Link
              to="/admin"
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-violet-300 hover:bg-violet-50/40 transition-colors"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">Event Management</p>
                <p className="text-xs text-slate-500">Create, edit &amp; configure seat layouts</p>
              </div>
              <span className="text-violet-600 font-bold">→</span>
            </Link>
            <Link
              to="/admin/bookings"
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-violet-300 hover:bg-violet-50/40 transition-colors"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">Booking Management</p>
                <p className="text-xs text-slate-500">Inspect passes, seats &amp; check-ins</p>
              </div>
              <span className="text-violet-600 font-bold">→</span>
            </Link>
            <Link
              to="/admin/customers"
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-violet-300 hover:bg-violet-50/40 transition-colors"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">Customer Management</p>
                <p className="text-xs text-slate-500">Review registered customers &amp; activity</p>
              </div>
              <span className="text-violet-600 font-bold">→</span>
            </Link>
          </div>
        </div>
      </section>

      <TicketCheckInDialog open={checkInOpen} onOpenChange={setCheckInOpen} />
    </div>
  );
}
