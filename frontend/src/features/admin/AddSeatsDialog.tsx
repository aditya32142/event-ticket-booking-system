import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/client';
import { addEventSeats } from '../../api/eventsApi';
import type { EventDTO } from '../../api/types';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { validateAddSeats } from '../../lib/validators';

interface AddSeatsDialogProps {
  event: EventDTO | null;
  onClose: () => void;
}

function AddSeatsBody({ event, onClose }: { event: EventDTO; onClose: () => void }) {
  const [seats, setSeats] = useState('');
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const mutation = useMutation({
    mutationFn: () => addEventSeats(event.id, Number(seats)),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast(`Added seats. ${updated.seatsAvailable} / ${updated.totalSeats} available.`, 'success');
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setError(err.message);
        return;
      }
      setError('Unable to add seats. Please try again.');
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validationError = validateAddSeats(seats);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    mutation.mutate();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
        Current capacity: <span className="font-semibold">{event.seatsAvailable} / {event.totalSeats}</span> seats
      </div>

      <Input
        label="Seats to add"
        type="number"
        min="1"
        step="1"
        placeholder="25"
        value={seats}
        onChange={(e) => setSeats(e.target.value)}
        error={error ?? undefined}
      />

      <div className="flex justify-end gap-3 pt-1">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          Add seats
        </Button>
      </div>
    </form>
  );
}

export function AddSeatsDialog({ event, onClose }: AddSeatsDialogProps) {
  return (
    <Modal
      open={event !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={event ? `Add seats · ${event.name}` : 'Add seats'}
      description="Increase available capacity and total seats atomically."
    >
      {event && <AddSeatsBody key={event.id} event={event} onClose={onClose} />}
    </Modal>
  );
}
