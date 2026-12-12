import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { validateBookingTicket } from '../../api/bookingsApi';
import { ApiError } from '../../api/client';
import type { TicketValidationResultDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { formatLocalDateTime } from '../../lib/dates';

interface TicketCheckInDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TicketCheckInDialog({ open, onOpenChange }: TicketCheckInDialogProps) {
  const { showToast } = useToast();
  const [ticketInput, setTicketInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<TicketValidationResultDTO | null>(null);

  const mutation = useMutation({
    mutationFn: (code: string) => validateBookingTicket(code),
    onSuccess: (data) => {
      setErrorMessage(null);
      setResult(data);
      showToast(`Checked in ${data.attendee.name} (${data.booking.ticketCode})`, 'success');
    },
    onError: (err) => {
      setResult(null);
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to validate ticket code right now.');
      }
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = ticketInput.trim();
    if (!cleaned) {
      setErrorMessage('Enter or paste an ETX ticket code or scanned QR payload.');
      return;
    }
    setErrorMessage(null);
    mutation.mutate(cleaned);
  }

  function handleClose(nextOpen: boolean) {
    if (!nextOpen) {
      setTicketInput('');
      setErrorMessage(null);
      setResult(null);
    }
    onOpenChange(nextOpen);
  }

  return (
    <Modal
      open={open}
      onOpenChange={handleClose}
      title="Verify Ticket / QR Check-In"
      description="Enter an attendee ticket code (e.g. ETX-...) or paste scanned QR text to validate and check in."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Ticket Code or QR Payload"
          placeholder="ETX-CONF112233 or EVENTIX:ETX-CONF112233"
          value={ticketInput}
          onChange={(e) => setTicketInput(e.target.value)}
        />

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
          >
            {errorMessage}
          </div>
        )}

        {result && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2 text-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <Badge tone="emerald">Check-In Confirmed</Badge>
              <span className="font-mono text-xs font-bold text-slate-800">
                {result.booking.ticketCode}
              </span>
            </div>
            <div>
              <p className="font-bold text-slate-900">{result.booking.event.name}</p>
              <p className="text-xs text-slate-600">{result.booking.event.venue}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <div>
                <span className="text-slate-500 block">Attendee</span>
                <span className="font-semibold text-slate-900">{result.attendee.name}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Passes</span>
                <span className="font-semibold text-slate-900">
                  {result.booking.tickets} {result.booking.tickets === 1 ? 'seat' : 'seats'}
                </span>
              </div>
              {result.booking.checkedInAt && (
                <div className="col-span-2">
                  <span className="text-slate-500 block">Checked in at</span>
                  <span className="font-semibold text-slate-800">
                    {formatLocalDateTime(result.booking.checkedInAt)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={() => handleClose(false)}>
            Close
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Verifying...' : 'Verify & Check In'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
