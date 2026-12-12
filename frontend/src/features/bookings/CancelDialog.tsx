import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cancelBooking } from '../../api/bookingsApi';
import { ApiError } from '../../api/client';
import type { BookingDTO } from '../../api/types';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { formatInrNumeric } from '../../lib/money';

export function CancelDialog({
  booking,
  open,
  onOpenChange,
}: {
  booking: BookingDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) setErrorMsg(null);
  }, [open, booking?.id]);

  const mutation = useMutation({
    mutationFn: () => cancelBooking(booking!.id),
    onSuccess: () => {
      showToast('Booking cancelled and seats returned.');
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      onOpenChange(false);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        if (err.code === 'ALREADY_CANCELLED' || err.code === 'EVENT_STARTED') {
          void queryClient.invalidateQueries({ queryKey: ['bookings'] });
          void queryClient.invalidateQueries({ queryKey: ['events'] });
        }
      } else {
        setErrorMsg('Unable to cancel booking right now.');
      }
    },
  });

  if (!booking) return null;

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Cancel this booking?"
      description={`${booking.event.name} (${booking.event.code})`}
    >
      <div className="space-y-4 text-sm">
        {errorMsg && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 font-medium text-rose-800">
            {errorMsg}
          </div>
        )}

        <p className="text-slate-600">
          Cancelling will release{' '}
          <span className="font-semibold text-slate-900">{booking.tickets}</span> ticket(s) (total{' '}
          <span className="font-semibold text-slate-900">
            {formatInrNumeric(booking.totalPrice)}
          </span>
          ) back to available seats. This action cannot be undone.
        </p>

        <div className="flex justify-end gap-3 pt-2">
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={mutation.isPending}
          >
            Keep booking
          </Button>
          <Button
            variant="danger"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'Cancelling...' : 'Confirm cancellation'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
