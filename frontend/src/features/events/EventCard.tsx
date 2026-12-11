import type { EventDTO } from '../../api/types';

export function EventCard({
  event,
}: {
  event: EventDTO;
  now: Date;
  onBook: (event: EventDTO) => void;
  onDetails?: (event: EventDTO) => void;
}) {
  return <div>{event.name} stub</div>;
}
