import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listAdminBookings } from '../../api/adminApi';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { formatLocalDateTime } from '../../lib/dates';
import { formatInrNumeric } from '../../lib/money';
import { TicketCheckInDialog } from './TicketCheckInDialog';

export function AdminBookingsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');
  const [checkInOpen, setCheckInOpen] = useState(false);

  const query = useQuery({
    queryKey: ['admin', 'bookings'],
    queryFn: listAdminBookings,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (query.data ?? []).filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.ticketCode.toLowerCase().includes(q) ||
        b.event.name.toLowerCase().includes(q) ||
        b.event.code.toLowerCase().includes(q) ||
        b.customer.name.toLowerCase().includes(q) ||
        b.customer.email.toLowerCase().includes(q)
      );
    });
  }, [query.data, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Booking Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review all customer reservations, seat assignments, and ticket check-ins.
          </p>
        </div>
        <Button type="button" onClick={() => setCheckInOpen(true)}>
          Verify Ticket / QR
        </Button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['all', 'confirmed', 'cancelled'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border capitalize cursor-pointer ${
                statusFilter === status
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-violet-300'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Search bookings"
          placeholder="Search by code, event, or customer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-72 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
      </div>

      {query.isLoading && (
        <div className="h-48 rounded-2xl border border-slate-200 bg-white animate-pulse" />
      )}

      {query.isError && (
        <ErrorState
          message={query.error instanceof Error ? query.error.message : 'Failed to load bookings'}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.isSuccess && filtered.length === 0 && (
        <EmptyState
          title="No matching bookings"
          description="Try clearing your search or status filter."
        />
      )}

      {query.isSuccess && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-violet-700 bg-violet-50 border border-violet-200 rounded-md px-2 py-0.5">
                    {b.ticketCode}
                  </span>
                  <Badge tone={b.status === 'confirmed' ? 'emerald' : 'slate'}>{b.status}</Badge>
                  {b.checkedInAt && <Badge tone="indigo">Checked In</Badge>}
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  {b.event.name}{' '}
                  <span className="font-mono text-xs text-slate-500">({b.event.code})</span>
                </h2>
                <p className="text-xs text-slate-600">
                  Customer: <span className="font-semibold">{b.customer.name}</span> ({b.customer.email}) · Booked{' '}
                  {formatLocalDateTime(b.bookedAt)}
                </p>
                {b.items.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {b.items.map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700"
                      >
                        <span className="font-mono font-bold text-violet-700">{item.seatLabel}</span>
                        <span>({item.categoryName})</span>
                        <span>· {item.attendeeName}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-left lg:text-right shrink-0">
                <p className="text-lg font-extrabold text-slate-900">
                  {formatInrNumeric(b.totalPrice)}
                </p>
                <p className="text-xs text-slate-500">
                  {b.tickets} {b.tickets === 1 ? 'ticket' : 'tickets'}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <TicketCheckInDialog open={checkInOpen} onOpenChange={setCheckInOpen} />
    </div>
  );
}
