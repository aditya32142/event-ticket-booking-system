import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { bookEventTickets, getEventSeats } from '../../api/eventsApi';
import type { BookingDTO, EventDTO, EventSeatDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { ErrorState } from '../../components/ErrorState';
import { Input } from '../../components/Input';
import { useToast } from '../../components/Toast';
import { formatLocalDateTime } from '../../lib/dates';
import { formatInr, formatInrNumeric } from '../../lib/money';
import { useAuth } from '../auth/AuthContext';

type Step = 'seats' | 'attendees' | 'review' | 'confirmed';

interface AttendeeDraft {
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string;
}

interface AttendeeFieldError {
  attendeeName?: string;
  attendeeEmail?: string;
  attendeePhone?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9][0-9\s\-().]{6,20}$/;

function validateAttendeeDraft(draft: AttendeeDraft): AttendeeFieldError {
  const err: AttendeeFieldError = {};
  const name = draft.attendeeName.trim();
  const email = draft.attendeeEmail.trim();
  const phone = draft.attendeePhone.trim();

  if (!name || name.length > 100) {
    err.attendeeName = 'Full name is required (1–100 characters)';
  }
  if (!EMAIL_RE.test(email) || email.length > 255) {
    err.attendeeEmail = 'Valid email address is required';
  }
  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (!PHONE_RE.test(phone) || digits.length < 7 || digits.length > 15) {
      err.attendeePhone = 'Enter a valid phone number (7–15 digits, optional +country code)';
    }
  }
  return err;
}

export function AssignedSeatBookingFlow({
  event,
  onClose,
}: {
  event: EventDTO;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [step, setStep] = useState<Step>('seats');
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [attendeesBySeat, setAttendeesBySeat] = useState<Record<string, AttendeeDraft>>({});
  const [attendeeErrors, setAttendeeErrors] = useState<Record<string, AttendeeFieldError>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingDTO | null>(null);

  const seatsQuery = useQuery({
    queryKey: ['events', event.id, 'seats'],
    queryFn: () => getEventSeats(event.id),
  });

  const seats = useMemo(() => seatsQuery.data?.seats ?? [], [seatsQuery.data]);
  const categories = useMemo(() => seatsQuery.data?.categories ?? [], [seatsQuery.data]);

  const seatsById = useMemo(() => new Map(seats.map((s) => [s.id, s])), [seats]);
  const selectedSeats = useMemo(
    () =>
      selectedSeatIds
        .map((id) => seatsById.get(id))
        .filter((s): s is EventSeatDTO => Boolean(s)),
    [selectedSeatIds, seatsById],
  );

  const groupedRows = useMemo(() => {
    const rows = new Map<string, EventSeatDTO[]>();
    for (const s of seats) {
      const list = rows.get(s.rowLabel) ?? [];
      list.push(s);
      rows.set(s.rowLabel, list);
    }
    return Array.from(rows.entries()).map(([rowLabel, rowSeats]) => ({
      rowLabel,
      categoryName: rowSeats[0]?.categoryName ?? '',
      price: rowSeats[0]?.price ?? 0,
      color: rowSeats[0]?.color ?? '#6d28d9',
      seats: [...rowSeats].sort((a, b) => a.seatNumber - b.seatNumber),
    }));
  }, [seats]);

  const totalAmount = useMemo(
    () => selectedSeats.reduce((sum, s) => sum + s.price, 0),
    [selectedSeats],
  );

  const mutation = useMutation({
    mutationFn: () =>
      bookEventTickets(event.id, {
        selections: selectedSeats.map((seat) => {
          const draft = attendeesBySeat[seat.id] ?? {
            attendeeName: '',
            attendeeEmail: '',
            attendeePhone: '',
          };
          const phoneTrimmed = draft.attendeePhone.trim();
          return {
            seatId: seat.id,
            attendeeName: draft.attendeeName.trim(),
            attendeeEmail: draft.attendeeEmail.trim(),
            attendeePhone: phoneTrimmed || null,
          };
        }),
      }),
    onSuccess: (booking) => {
      setConfirmedBooking(booking);
      setStep('confirmed');
      showToast(`Booked ${booking.tickets} seat(s) for ${booking.event.name}!`);
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setServerError(err.message);
        if (err.code === 'SEAT_UNAVAILABLE' || err.code === 'SOLD_OUT') {
          setSelectedSeatIds([]);
          setStep('seats');
          void seatsQuery.refetch();
          void queryClient.invalidateQueries({ queryKey: ['events'] });
        }
        return;
      }
      setServerError('Booking failed. Please try again.');
    },
  });

  function toggleSeat(seat: EventSeatDTO) {
    if (seat.status !== 'available') return;
    setServerError(null);
    setSelectedSeatIds((prev) =>
      prev.includes(seat.id) ? prev.filter((id) => id !== seat.id) : [...prev, seat.id],
    );
  }

  function updateAttendeeField(seatId: string, field: keyof AttendeeDraft, value: string) {
    setAttendeesBySeat((prev) => ({
      ...prev,
      [seatId]: {
        attendeeName: prev[seatId]?.attendeeName ?? '',
        attendeeEmail: prev[seatId]?.attendeeEmail ?? '',
        attendeePhone: prev[seatId]?.attendeePhone ?? '',
        [field]: value,
      },
    }));
  }

  function fillFirstAttendeeFromAccount() {
    const firstSeat = selectedSeats[0];
    if (!firstSeat || !user) return;
    setAttendeesBySeat((prev) => ({
      ...prev,
      [firstSeat.id]: {
        attendeeName: user.name,
        attendeeEmail: user.email,
        attendeePhone: prev[firstSeat.id]?.attendeePhone ?? '',
      },
    }));
    setAttendeeErrors((prev) => ({ ...prev, [firstSeat.id]: {} }));
  }

  function handleContinueToReview() {
    const nextErrors: Record<string, AttendeeFieldError> = {};
    let hasError = false;
    for (const seat of selectedSeats) {
      const draft = attendeesBySeat[seat.id] ?? {
        attendeeName: '',
        attendeeEmail: '',
        attendeePhone: '',
      };
      const fieldErr = validateAttendeeDraft(draft);
      if (Object.keys(fieldErr).length > 0) {
        nextErrors[seat.id] = fieldErr;
        hasError = true;
      }
    }
    setAttendeeErrors(nextErrors);
    if (!hasError) {
      setServerError(null);
      setStep('review');
    }
  }

  const stepsOrder: Array<{ key: Step; label: string }> = [
    { key: 'seats', label: '1. Select Seats' },
    { key: 'attendees', label: '2. Attendees' },
    { key: 'review', label: '3. Review' },
    { key: 'confirmed', label: '4. Confirmed' },
  ];

  return (
    <div className="space-y-5">
      {/* Progress Stepper */}
      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {stepsOrder.map((s) => {
          const active = step === s.key;
          return (
            <li
              key={s.key}
              className={`rounded-lg border px-3 py-2 font-semibold text-center ${
                active
                  ? 'border-violet-600 bg-violet-50 text-violet-700'
                  : 'border-slate-200 bg-slate-50 text-slate-500'
              }`}
            >
              {s.label}
            </li>
          );
        })}
      </ol>

      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {serverError}
        </div>
      )}

      {/* STEP 1: Interactive Seat Map */}
      {step === 'seats' && (
        <div className="space-y-4">
          {seatsQuery.isLoading && (
            <div className="h-56 rounded-2xl border border-slate-200 bg-slate-50 animate-pulse flex items-center justify-center text-sm text-slate-500">
              Loading seat layout...
            </div>
          )}

          {seatsQuery.isError && (
            <ErrorState
              message={
                seatsQuery.error instanceof Error
                  ? seatsQuery.error.message
                  : 'Failed to load seat layout'
              }
              onRetry={() => void seatsQuery.refetch()}
            />
          )}

          {seatsQuery.isSuccess && (
            <>
              {/* Category Legend */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  {categories.map((cat) => (
                    <div key={cat.id} className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <span
                        className="h-3 w-3 rounded-sm shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span>{cat.name}:</span>
                      <span className="text-violet-700">
                        {cat.availableCount > 0 ? `${formatInr(cat.price)} (${cat.availableCount} left)` : 'Sold out'}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-3 w-3 rounded border border-violet-400 bg-white inline-block" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-3 w-3 rounded bg-violet-600 inline-block" />
                    Selected
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-3 w-3 rounded bg-slate-200 inline-block" />
                    Booked
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-3 w-3 rounded bg-amber-100 border border-amber-300 inline-block" />
                    Blocked
                  </span>
                </div>
              </div>

              {/* Eventix Stage Indicator */}
              <div className="rounded-xl bg-gradient-to-r from-violet-900 via-indigo-900 to-slate-900 py-2 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-violet-100 shadow-xs">
                Stage · Front Facing
              </div>

              {/* Seat Rows */}
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {groupedRows.map((row) => (
                  <div
                    key={row.rowLabel}
                    className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl border border-slate-100 bg-white p-2.5"
                  >
                    <div className="flex items-center gap-2 sm:w-36 shrink-0">
                      <span
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-white"
                        style={{ backgroundColor: row.color }}
                      >
                        {row.rowLabel}
                      </span>
                      <div className="text-xs leading-tight">
                        <p className="font-bold text-slate-800">{row.categoryName}</p>
                        <p className="text-slate-500">{formatInr(row.price)}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {row.seats.map((seat) => {
                        const isSelected = selectedSeatIds.includes(seat.id);
                        const isAvailable = seat.status === 'available';
                        return (
                          <button
                            key={seat.id}
                            type="button"
                            disabled={!isAvailable}
                            aria-pressed={isSelected}
                            aria-label={`Seat ${seat.seatLabel} (${seat.categoryName}, ${formatInr(seat.price)}, ${seat.status})`}
                            onClick={() => toggleSeat(seat)}
                            className={`min-w-9 h-8 px-2 rounded-lg text-xs font-bold border transition-all ${
                              isSelected
                                ? 'bg-violet-600 text-white border-violet-600 shadow-xs scale-105 cursor-pointer'
                                : isAvailable
                                  ? 'bg-white text-slate-800 border-slate-300 hover:border-violet-500 hover:bg-violet-50 cursor-pointer'
                                  : seat.status === 'blocked'
                                    ? 'bg-amber-50 text-amber-400 border-amber-200 cursor-not-allowed'
                                    : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                            }`}
                          >
                            {seat.seatLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Sticky Selection Summary */}
              <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Selected Seats ({selectedSeats.length})
                  </p>
                  <p className="text-sm font-semibold text-slate-900">
                    {selectedSeats.length === 0
                      ? 'Tap any available seats above to begin'
                      : selectedSeats.map((s) => `${s.seatLabel} (${s.categoryName})`).join(', ')}
                  </p>
                  <p className="text-sm font-extrabold text-violet-700">
                    Total: {formatInrNumeric(totalAmount)}
                  </p>
                </div>

                <div className="flex gap-2 shrink-0">
                  <Button type="button" variant="secondary" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    disabled={selectedSeats.length === 0}
                    onClick={() => setStep('attendees')}
                  >
                    Continue to Attendees →
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* STEP 2: Per-Ticket Attendee Forms */}
      {step === 'attendees' && (
        <div className="space-y-4">
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {selectedSeats.map((seat, idx) => {
              const draft = attendeesBySeat[seat.id] ?? {
                attendeeName: '',
                attendeeEmail: '',
                attendeePhone: '',
              };
              const err = attendeeErrors[seat.id] ?? {};
              return (
                <div
                  key={seat.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="indigo">
                        Seat {seat.seatLabel} · {seat.categoryName}
                      </Badge>
                      <span className="text-xs font-bold text-slate-700">
                        {formatInr(seat.price)}
                      </span>
                    </div>

                    {idx === 0 && user && (
                      <button
                        type="button"
                        onClick={fillFirstAttendeeFromAccount}
                        className="text-xs font-semibold text-violet-700 hover:text-violet-800 cursor-pointer"
                      >
                        Use my account details
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Input
                      label={`Attendee ${idx + 1} Full Name`}
                      placeholder="Full name"
                      value={draft.attendeeName}
                      onChange={(e) => updateAttendeeField(seat.id, 'attendeeName', e.target.value)}
                      error={err.attendeeName}
                    />
                    <Input
                      label={`Attendee ${idx + 1} Email`}
                      type="email"
                      placeholder="email@example.com"
                      value={draft.attendeeEmail}
                      onChange={(e) => updateAttendeeField(seat.id, 'attendeeEmail', e.target.value)}
                      error={err.attendeeEmail}
                    />
                    <Input
                      label={`Attendee ${idx + 1} Phone (optional)`}
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={draft.attendeePhone}
                      onChange={(e) => updateAttendeeField(seat.id, 'attendeePhone', e.target.value)}
                      error={err.attendeePhone}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between gap-3 pt-2 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setStep('seats')}>
              ← Back to Seats
            </Button>
            <Button type="button" onClick={handleContinueToReview}>
              Review Booking →
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: Review & Confirm */}
      {step === 'review' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">{event.name}</h3>
              <p className="text-xs text-slate-600">
                {event.venue} · {formatLocalDateTime(event.dateTime)}
              </p>
            </div>

            <div className="divide-y divide-slate-200 border-t border-slate-200">
              {selectedSeats.map((seat) => {
                const draft = attendeesBySeat[seat.id]!;
                return (
                  <div
                    key={seat.id}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-violet-700">{seat.seatLabel}</span>{' '}
                      <span className="font-semibold text-slate-700">({seat.categoryName})</span> ·{' '}
                      <span className="font-semibold text-slate-900">{draft.attendeeName}</span>{' '}
                      <span className="text-slate-500">({draft.attendeeEmail})</span>
                      {draft.attendeePhone.trim() && (
                        <span className="text-slate-500"> · {draft.attendeePhone.trim()}</span>
                      )}
                    </div>
                    <span className="font-bold text-slate-900">{formatInr(seat.price)}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <span className="text-sm font-semibold text-slate-700">
                Total ({selectedSeats.length} {selectedSeats.length === 1 ? 'seat' : 'seats'})
              </span>
              <span className="text-xl font-extrabold text-violet-700">
                {formatInrNumeric(totalAmount)}
              </span>
            </div>
          </div>

          <div className="flex justify-between gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={mutation.isPending}
              onClick={() => setStep('attendees')}
            >
              ← Edit Attendees
            </Button>
            <Button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
              {mutation.isPending ? 'Confirming...' : 'Confirm Booking'}
            </Button>
          </div>
        </div>
      )}

      {/* STEP 4: Confirmation */}
      {step === 'confirmed' && confirmedBooking && (
        <div className="space-y-4 text-center py-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-2">
            <Badge tone="emerald">Booking Confirmed</Badge>
            <h3 className="text-lg font-extrabold text-slate-900">
              {confirmedBooking.tickets} {confirmedBooking.tickets === 1 ? 'Seat' : 'Seats'} Reserved!
            </h3>
            <p className="text-xs text-slate-600">
              Pass Code:{' '}
              <span className="font-mono font-bold text-violet-700">
                {confirmedBooking.ticketCode}
              </span>
            </p>
            <p className="text-sm font-bold text-slate-900">
              Total Paid: {formatInrNumeric(confirmedBooking.totalPrice)}
            </p>
          </div>

          <div className="flex justify-center gap-3">
            <Link
              to="/bookings"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              View QR Pass &amp; PDF
            </Link>
            <Button type="button" variant="secondary" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
