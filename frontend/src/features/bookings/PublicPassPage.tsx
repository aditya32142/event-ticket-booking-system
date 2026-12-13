import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { getPublicPass } from '../../api/bookingsApi';
import { Badge } from '../../components/Badge';
import { BrandLogo } from '../../components/BrandLogo';
import { ErrorState } from '../../components/ErrorState';
import { formatLocalDateTime } from '../../lib/dates';
import { TicketPassCard } from './TicketPassCard';

export function PublicPassPage() {
  const { ticketCode = '' } = useParams();

  const passQuery = useQuery({
    queryKey: ['public-pass', ticketCode],
    queryFn: () => getPublicPass(ticketCode),
    enabled: Boolean(ticketCode),
    retry: false,
  });

  const booking = passQuery.data;
  const isCancelled = booking?.status === 'cancelled';
  const isCheckedIn = Boolean(booking?.checkedInAt);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <BrandLogo to="/" subtitle="Verified Pass" />
          <Link
            to="/"
            className="text-xs font-semibold text-violet-700 hover:text-violet-800"
          >
            Explore Eventix →
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 space-y-5">
        {passQuery.isLoading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Validating Eventix pass...
          </div>
        )}

        {passQuery.isError && (
          <ErrorState
            message="We could not find a matching Eventix pass for this QR code."
            onRetry={() => void passQuery.refetch()}
          />
        )}

        {passQuery.isSuccess && booking && (
          <>
            <section
              aria-label="Pass Verification Status"
              className={`rounded-2xl border p-5 space-y-3 ${
                isCancelled
                  ? 'border-rose-200 bg-rose-50/70'
                  : 'border-emerald-200 bg-emerald-50/70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone={isCancelled ? 'rose' : 'emerald'}>
                  {isCancelled
                    ? 'Cancelled Pass'
                    : isCheckedIn
                      ? 'Check-In Confirmed'
                      : 'Valid Confirmed Pass'}
                </Badge>
                <span className="font-mono text-xs font-semibold text-slate-700">
                  {booking.ticketCode ?? ticketCode}
                </span>
              </div>

              <div>
                <h1 className="text-base font-bold text-slate-900">{booking.event.name}</h1>
                <p className="text-xs text-slate-600">{booking.event.venue}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-slate-500">Attendee</p>
                  <p className="font-semibold text-slate-900">
                    {booking.attendeeName ?? 'Eventix Guest'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Passes</p>
                  <p className="font-semibold text-slate-900">
                    {booking.tickets} {booking.tickets === 1 ? 'seat' : 'seats'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">
                    {isCancelled ? 'Status' : isCheckedIn ? 'Checked in at' : 'Entry Status'}
                  </p>
                  <p className="font-semibold text-slate-900">
                    {isCancelled
                      ? 'Cancelled — Not valid for entry'
                      : booking.checkedInAt
                        ? formatLocalDateTime(booking.checkedInAt)
                        : 'Verified — Ready for gate check-in'}
                  </p>
                </div>
              </div>
            </section>

            <TicketPassCard
              booking={booking}
              attendeeName={booking.attendeeName}
            />
          </>
        )}
      </main>
    </div>
  );
}
