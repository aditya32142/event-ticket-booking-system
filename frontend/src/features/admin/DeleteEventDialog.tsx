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
  const [cancelledCleanupPrompt, setCancelledCleanupPrompt] = useState<string | null>(null);
  const [confirmCancelledChecked, setConfirmCancelledChecked] = useState(false);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const mutation = useMutation({
    mutationFn: (confirmCancelledCleanup: boolean) => deleteEvent(event.id, confirmCancelledCleanup),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['categories'] }),
        queryClient.invalidateQueries({ queryKey: ['admin'] }),
      ]);
      showToast('Event deleted.', 'success');
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.code === 'EVENT_HAS_CANCELLED_BOOKINGS') {
          setErrorMessage(null);
          setCancelledCleanupPrompt(err.message);
          setConfirmCancelledChecked(false);
          return;
        }
        setCancelledCleanupPrompt(null);
        setErrorMessage(err.message);
        return;
      }
      setCancelledCleanupPrompt(null);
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

      {cancelledCleanupPrompt && (
        <div
          role="alert"
          className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-900"
        >
          <p className="font-medium">{cancelledCleanupPrompt}</p>
          <label className="flex items-start gap-2 text-xs font-medium text-amber-950 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmCancelledChecked}
              onChange={(e) => setConfirmCancelledChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-amber-400 text-rose-600 focus:ring-rose-500"
            />
            <span>
              I understand this will permanently delete cancelled booking history for this event.
            </span>
          </label>
        </div>
      )}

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
          disabled={
            mutation.isPending || (cancelledCleanupPrompt !== null && !confirmCancelledChecked)
          }
          onClick={() => {
            setErrorMessage(null);
            mutation.mutate(cancelledCleanupPrompt !== null && confirmCancelledChecked);
          }}
        >
          {cancelledCleanupPrompt ? 'Delete event & cancelled history' : 'Confirm delete'}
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
      description="Events with confirmed bookings cannot be deleted."
    >
      {event && <DeleteEventBody key={event.id} event={event} onClose={onClose} />}
    </Modal>
  );
}
