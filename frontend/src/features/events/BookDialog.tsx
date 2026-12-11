import type { EventDTO } from '../../api/types';

export function BookDialog({
  event,
}: {
  event: EventDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return <div>{event?.name ?? 'Book dialog stub'}</div>;
}
