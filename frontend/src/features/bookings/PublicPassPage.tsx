import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { getPublicPass, validateBookingTicket } from '../../api/bookingsApi';
import { ApiError } from '../../api/client';
import { Badge } from '../../components/Badge';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/Button';
import { ErrorState } from '../../components/ErrorState';
import { formatLocalDateTime } from '../../lib/dates';
import { useAuth } from '../auth/AuthContext';
import { TicketPassCard } from './TicketPassCard';

type AdminValidationState =
  | 'Valid'
  | 'Check-in Successful'
  | 'Already Checked In'
  | 'Cancelled'
  | 'Invalid';

export function PublicPassPage() {
  const { ticketCode = '' } = useParams();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const queryClient = useQueryClient();
  const [checkInOutcome, setCheckInOutcome] = useState<
    'Check-in Successful' | 'Already Checked In' | 'Cancelled' | 'Invalid' | null
  >(null);
  const [checkInError, setCheckInError] = useState<string | null>(null);

  const passQuery = useQuery({
    queryKey: ['public-pass', ticketCode],
    queryFn: () => getPublicPass(ticketCode),
    enabled: Boolean(ticketCode),
    retry: false,
  });

  const checkInMutation = useMutation({
    mutationFn: (code: string) => validateBookingTicket(code),
    onSuccess: async () => {
      setCheckInError(null);
      setCheckInOutcome('Check-in Successful');
      await queryClient.invalidateQueries({ queryKey: ['public-pass', ticketCode] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.code === 'ALREADY_CHECKED_IN') {
          setCheckInOutcome('Already Checked In');
          setCheckInError(null);
          return;
        }
        if (err.code === 'TICKET_CANCELLED') {
          setCheckInOutcome('Cancelled');
          setCheckInError(null);
          return;
        }
        if (err.code === 'TICKET_NOT_FOUND') {
          setCheckInOutcome('Invalid');
          setCheckInError(null);
          return;
        }
        setCheckInError(err.message);
        return;
      }
      setCheckInError('Unable to complete check-in. Please try again.');
    },
  });

  const booking = passQuery.data;
  const isCancelled = booking?.status === 'cancelled';
  const isCheckedIn = Boolean(booking?.checkedInAt);

  const adminStatus: AdminValidationState = passQuery.isError
    ? 'Invalid'
    : checkInOutcome ??
      (isCancelled ? 'Cancelled' : isCheckedIn ? 'Already Checked In' : 'Valid');

  const adminBadgeTone =
    adminStatus === 'Valid' || adminStatus === 'Check-in Successful'
      ? 'emerald'
      : adminStatus === 'Already Checked In'
        ? 'amber'
        : 'rose';

  if (isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <header className="border-b border-slate-200 bg-white">
          <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between">
            <BrandLogo to="/admin" subtitle="Gate Validation" />
            <Link
              to="/admin/bookings"
              className="text-xs font-semibold text-violet-700 hover:text-violet-800"
            >
              Admin Portal →
            </Link>
          </div>
        </header>

        <main className="flex-1 max-w-md w-full mx-auto px-4 py-6">
          {passQuery.isLoading && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
              Validating ticket...
            </div>
          )}

          {passQuery.isError && (
            <section
              aria-label="Admin Ticket Validation"
              className="rounded-2xl border border-rose-200 bg-white p-6 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone="rose">Invalid</Badge>
                <span className="font-mono text-xs font-semibold text-slate-600">
                  {ticketCode}
                </span>
              </div>
              <p className="text-sm text-slate-600">
                No booking matches this ticket QR code.
              </p>
            </section>
          )}

          {passQuery.isSuccess && booking && (
            <section
              aria-label="Admin Ticket Validation"
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone={adminBadgeTone}>{adminStatus}</Badge>
                <span className="font-mono text-xs font-semibold text-slate-700">
                  {booking.ticketCode ?? ticketCode}
                </span>
              </div>

              <div className="space-y-3 divide-y divide-slate-100 text-sm">
                <div className="pt-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Event
                  </p>
                  <p className="mt-0.5 font-bold text-slate-900">{booking.event.name}</p>
                </div>
                <div className="pt-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Attendee
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {booking.attendeeName ?? 'Eventix Guest'}
                  </p>
                </div>
                <div className="pt-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Ticket Code
                    </p>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900">
                      {booking.ticketCode ?? ticketCode}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Seats
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {booking.tickets} {booking.tickets === 1 ? 'seat' : 'seats'}
                    </p>
                  </div>
                </div>
              </div>

              {checkInError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  {checkInError}
                </div>
              )}

              {adminStatus === 'Valid' && (
                <Button
                  type="button"
                  className="w-full"
                  disabled={checkInMutation.isPending}
                  onClick={() => checkInMutation.mutate(booking.ticketCode ?? ticketCode)}
                >
                  {checkInMutation.isPending ? 'Checking in...' : 'Confirm Check-In'}
                </Button>
              )}
            </section>
          )}
        </main>
      </div>
    );
  }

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
