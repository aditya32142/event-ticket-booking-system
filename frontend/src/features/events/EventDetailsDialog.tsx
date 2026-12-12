import type { EventDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EventImage } from '../../components/EventImage';
import { Modal } from '../../components/Modal';
import { formatLocalDateTime } from '../../lib/dates';
import { getEventMedia } from '../../lib/eventMedia';
import { formatInr } from '../../lib/money';

export function EventDetailsDialog({
  event,
  open,
  onOpenChange,
  onBook,
  bookDisabled,
  bookLabel,
  isFollowingOrganizer,
  onToggleOrganizerFollow,
  followPending,
}: {
  event: EventDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBook: (event: EventDTO) => void;
  bookDisabled: boolean;
  bookLabel: string;
  isFollowingOrganizer?: boolean;
  onToggleOrganizerFollow?: (organizerName: string) => void;
  followPending?: boolean;
}) {
  if (!event) return null;
  const media = getEventMedia(event);
  const organizer = event.organizerName ?? 'Eventix Live';

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={event.name} description={`Code: ${event.code}`}>
      <div className="space-y-4 text-sm">
        <EventImage
          src={media.src}
          alt={media.alt}
          gradient={media.gradient}
          className="aspect-[16/9] w-full rounded-xl"
        />
        <div className="flex items-center gap-2">
          <Badge tone="indigo">{event.category}</Badge>
          <span className="text-slate-500">
            {event.seatsAvailable} of {event.totalSeats} seats available
          </span>
        </div>
        <dl className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <dt className="text-xs font-medium text-slate-500 uppercase">Organizer</dt>
              <dd className="font-semibold text-slate-900">{organizer}</dd>
            </div>
            {onToggleOrganizerFollow && (
              <button
                type="button"
                aria-pressed={Boolean(isFollowingOrganizer)}
                disabled={followPending}
                onClick={() => onToggleOrganizerFollow(organizer)}
                className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                  isFollowingOrganizer
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-violet-400 hover:text-violet-700'
                }`}
              >
                {isFollowingOrganizer ? 'Following Organizer' : '+ Follow Organizer'}
              </button>
            )}
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">Venue</dt>
            <dd className="font-semibold text-slate-900">{event.venue}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">Date & Time</dt>
            <dd className="font-semibold text-slate-900">{formatLocalDateTime(event.dateTime)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">Ticket Price</dt>
            <dd className="font-semibold text-slate-900">{formatInr(event.ticketPrice)}</dd>
          </div>
        </dl>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            disabled={bookDisabled}
            onClick={() => {
              onOpenChange(false);
              onBook(event);
            }}
          >
            {bookLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
