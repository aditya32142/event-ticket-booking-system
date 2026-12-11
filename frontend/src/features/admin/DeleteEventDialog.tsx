import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/client';
import { deleteEvent } from '../../api/eventsApi';
import type { EventDTO } from '../../api/types';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';

interface DeleteEventDialogProps {
  event: EventDTO | null;
  onClose: () => void;
}

function DeleteEventBody({ event, onClose }: { event: EventDTO; onClose: () => void }) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const mutation = useMutation({
    mutationFn: () => deleteEvent(event.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast('Event deleted.', 'success');
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        return;
      }
      setErrorMessage('Unable to delete event. Please try again.');
    },
  });

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Are you sure you want to delete{' '}
        <span className="font-semibold text-slate-900">{event.name}</span> ({event.code})? This
        action cannot be undone.
      </p>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
        >
          {errorMessage}
        </div>
      )}

      <div className="flex justify-end gap-3 pt-1">
        <Button type="button" variant="secondary" onClick={onClose}>
          Close
        </Button>
        <Button
          type="button"
          variant="danger"
          disabled={mutation.isPending}
          onClick={() => {
            setErrorMessage(null);
            mutation.mutate();
          }}
        >
          Confirm delete
        </Button>
      </div>
    </div>
  );
}

export function DeleteEventDialog({ event, onClose }: DeleteEventDialogProps) {
  return (
    <Modal
      open={event !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Delete event"
      description="Events with existing bookings cannot be deleted."
    >
      {event && <DeleteEventBody key={event.id} event={event} onClose={onClose} />}
    </Modal>
  );
}
