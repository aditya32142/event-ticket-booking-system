import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { listMyBookings } from '../../api/bookingsApi';
import type { BookingDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { formatLocalDateTime } from '../../lib/dates';
import { formatInrNumeric } from '../../lib/money';
import { CancelDialog } from './CancelDialog';

export function MyBookingsPage() {
  const [selectedCancel, setSelectedCancel] = useState<BookingDTO | null>(null);

  const query = useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: listMyBookings,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          View your confirmed and cancelled tickets. Confirmed bookings can be cancelled before the
          event starts.
        </p>
      </div>

      {query.isLoading && (
        <div className="space-y-3" aria-label="Loading bookings">
          {Array.from({ length: 3 }, (_, idx) => (
            <div
              key={idx}
              className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse"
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

      {query.isSuccess && query.data.length === 0 && (
        <EmptyState
          title="No bookings yet"
          description="When you book tickets for an event, your reservations will appear here."
          action={
            <Link
              to="/"
              className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Browse events
            </Link>
          }
        />
      )}

      {query.isSuccess && query.data.length > 0 && (
        <ul className="space-y-4">
          {query.data.map((booking) => (
            <li
              key={booking.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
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

              <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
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
          ))}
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
