import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { listMyBookings } from '../../api/bookingsApi';
import type { BookingDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { formatLocalDateTime } from '../../lib/dates';
import { assignUniqueEventMedia } from '../../lib/eventMedia';
import { formatInrNumeric } from '../../lib/money';
import { CancelDialog } from './CancelDialog';

type BookingFilter = 'all' | 'confirmed' | 'cancelled';

export function MyBookingsPage() {
  const [selectedCancel, setSelectedCancel] = useState<BookingDTO | null>(null);
  const [statusFilter, setStatusFilter] = useState<BookingFilter>('all');

  const query = useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: listMyBookings,
  });

  const bookings = useMemo(() => query.data ?? [], [query.data]);
  const confirmedCount = useMemo(
    () => bookings.filter((b) => b.status === 'confirmed').length,
    [bookings],
  );
  const cancelledCount = useMemo(
    () => bookings.filter((b) => b.status === 'cancelled').length,
    [bookings],
  );

  const visibleBookings = useMemo(() => {
    if (statusFilter === 'all') return bookings;
    return bookings.filter((b) => b.status === statusFilter);
  }, [bookings, statusFilter]);

  const bookingMediaMap = useMemo(
    () =>
      assignUniqueEventMedia(
        visibleBookings.map((b) => ({
          id: b.id,
          code: b.event.code,
          name: b.event.name,
          category: b.event.category,
        })),
      ),
    [visibleBookings],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View your confirmed and cancelled tickets. Confirmed bookings can be cancelled before the
            event starts.
          </p>
        </div>

        {query.isSuccess && bookings.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter bookings by status">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-violet-300'
              }`}
            >
              All ({bookings.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('confirmed')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                statusFilter === 'confirmed'
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-violet-300'
              }`}
            >
              Active Passes ({confirmedCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('cancelled')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                statusFilter === 'cancelled'
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-violet-300'
              }`}
            >
              Cancelled History ({cancelledCount})
            </button>
          </div>
        )}
      </div>

      {query.isLoading && (
        <div className="space-y-3" aria-label="Loading bookings">
          {Array.from({ length: 3 }, (_, idx) => (
            <div
              key={idx}
              className="h-28 rounded-2xl border border-slate-200 bg-white animate-pulse"
            />
          ))}
        </div>
      )}

      {query.isError && (
        <ErrorState
          message={query.error instanceof Error ? query.error.message : 'Failed to load bookings'}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.isSuccess && bookings.length === 0 && (
        <EmptyState
          title="No bookings yet"
          description="When you book tickets for an event, your reservations will appear here."
          action={
            <Link
              to="/"
              className="inline-flex items-center rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
            >
              Browse events
            </Link>
          }
        />
      )}

      {query.isSuccess && bookings.length > 0 && visibleBookings.length === 0 && (
        <EmptyState
          title="No bookings match this filter"
          description="Try switching back to All to inspect every pass."
          action={
            <Button variant="secondary" onClick={() => setStatusFilter('all')}>
              Show all bookings
            </Button>
          }
        />
      )}

      {query.isSuccess && visibleBookings.length > 0 && (
        <ul className="space-y-4">
          {visibleBookings.map((booking) => {
            const media = bookingMediaMap.get(booking.id)!;
            return (
              <li
                key={booking.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:border-violet-200 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div
                    className={`relative w-full sm:w-36 aspect-[16/10] shrink-0 rounded-xl overflow-hidden bg-gradient-to-br ${media.gradient}`}
                  >
                    <img
                      src={media.src}
                      alt={media.alt}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        {booking.event.code}
                      </span>
                      <Badge tone={booking.status === 'confirmed' ? 'emerald' : 'slate'}>
                        {booking.status}
                      </Badge>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                      {booking.event.name}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {booking.event.venue} · {formatLocalDateTime(booking.event.dateTime)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Booked {formatLocalDateTime(booking.bookedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100 shrink-0">
                  <div className="text-left md:text-right">
                    <p className="text-sm font-medium text-slate-600">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="text-base font-bold text-slate-900">
                      {formatInrNumeric(booking.totalPrice)}
                    </p>
                  </div>

                  {booking.canCancel && (
                    <Button variant="danger" onClick={() => setSelectedCancel(booking)}>
                      Cancel
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <CancelDialog
        booking={selectedCancel}
        open={selectedCancel !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedCancel(null);
        }}
      />
    </div>
  );
}
