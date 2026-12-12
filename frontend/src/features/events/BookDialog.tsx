import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/client';
import { bookEventTickets } from '../../api/eventsApi';
import type { EventDTO } from '../../api/types';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { formatLocalDateTime } from '../../lib/dates';
import { calculateExactTotal, formatInrNumeric } from '../../lib/money';
import { AssignedSeatBookingFlow } from './AssignedSeatBookingFlow';

export function BookDialog({
  event,
  open,
  onOpenChange,
}: {
  event: EventDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [rawTickets, setRawTickets] = useState('1');
  const [maxSeats, setMaxSeats] = useState(event?.seatsAvailable ?? 1);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (event && open) {
      setRawTickets('1');
      setMaxSeats(event.seatsAvailable);
      setServerError(null);
    }
  }, [event, open]);

  const mutation = useMutation({
    mutationFn: (tickets: number) => bookEventTickets(event!.id, tickets),
    onSuccess: (booking) => {
      showToast(`Booked ${booking.tickets} ticket(s) for ${booking.event.name}!`);
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      onOpenChange(false);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.code === 'INSUFFICIENT_SEATS') {
          const reported = err.details?.find((d) => typeof d.seatsAvailable === 'number')?.seatsAvailable;
          if (typeof reported === 'number') {
            setMaxSeats(reported);
            setRawTickets((prev) => {
              const num = Number(prev);
              return Number.isInteger(num) && num > reported ? String(Math.max(1, reported)) : prev;
            });
          }
          setServerError(err.message);
          void queryClient.invalidateQueries({ queryKey: ['events'] });
          return;
        }
        if (err.code === 'SOLD_OUT' || err.code === 'EVENT_STARTED') {
          setServerError(err.message);
          void queryClient.invalidateQueries({ queryKey: ['events'] });
          return;
        }
        setServerError(err.message);
      } else {
        setServerError('Booking failed. Please try again.');
      }
    },
  });

  if (!event) return null;

  const isWholePositive = /^\d+$/.test(rawTickets.trim());
  const parsedTickets = isWholePositive ? Number(rawTickets.trim()) : NaN;
  const isValidCount =
    Number.isInteger(parsedTickets) && parsedTickets >= 1 && parsedTickets <= maxSeats;
  const totalAmount = isValidCount
    ? calculateExactTotal(event.ticketPrice, parsedTickets)
    : 0;

  const adjustTickets = (delta: number) => {
    const current = isWholePositive ? parsedTickets : 1;
    const next = Math.min(Math.max(1, current + delta), Math.max(1, maxSeats));
    setRawTickets(String(next));
    setServerError(null);
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size={event.hasAssignedSeating ? 'xl' : 'md'}
      title={event.hasAssignedSeating ? `Select seats — ${event.name}` : `Book tickets — ${event.name}`}
      description={`${event.venue} · ${formatLocalDateTime(event.dateTime)}`}
    >
      {event.hasAssignedSeating ? (
        <AssignedSeatBookingFlow event={event} onClose={() => onOpenChange(false)} />
      ) : (
        <div className="space-y-5">
        {serverError && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {serverError}
          </div>
        )}

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between text-sm">
          <div>
            <p className="text-slate-600">Unit price</p>
            <p className="font-bold text-slate-900">{formatInrNumeric(event.ticketPrice)}</p>
          </div>
          <div className="text-right">
            <p className="text-slate-600">Available seats</p>
            <p className="font-bold text-slate-900">{maxSeats}</p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="ticket-stepper-input" className="text-sm font-medium text-slate-700">
            Tickets
          </label>
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              aria-label="Decrease tickets"
              onClick={() => adjustTickets(-1)}
              disabled={mutation.isPending || maxSeats < 1}
            >
              −
            </Button>
            <input
              id="ticket-stepper-input"
              type="text"
              inputMode="numeric"
              value={rawTickets}
              onChange={(e) => {
                setRawTickets(e.target.value);
                setServerError(null);
              }}
              className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <Button
              variant="secondary"
              aria-label="Increase tickets"
              onClick={() => adjustTickets(1)}
              disabled={mutation.isPending || maxSeats < 1}
            >
              +
            </Button>
          </div>
          {!isValidCount && (
            <p className="text-xs font-medium text-rose-600">
              Enter a whole number between 1 and {maxSeats}
            </p>
          )}
        </div>

        <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
          <span className="text-sm font-medium text-slate-600">Total price</span>
          <span className="text-xl font-bold text-indigo-700">{formatInrNumeric(totalAmount)}</span>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (isValidCount) mutation.mutate(parsedTickets);
            }}
            disabled={!isValidCount || mutation.isPending}
          >
            {mutation.isPending ? 'Booking...' : 'Confirm booking'}
          </Button>
        </div>
        </div>
      )}
    </Modal>
  );
}
