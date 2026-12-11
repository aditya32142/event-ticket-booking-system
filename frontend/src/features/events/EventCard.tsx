import type { EventCategory, EventDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { getBookability } from '../../lib/bookability';
import { formatLocalDateTime } from '../../lib/dates';
import { formatInr } from '../../lib/money';

const CATEGORY_TONES: Record<EventCategory, 'indigo' | 'sky' | 'emerald' | 'amber'> = {
  concert: 'indigo',
  conference: 'sky',
  sports: 'emerald',
  theatre: 'amber',
};

export function EventCard({
  event,
  now,
  onBook,
  onDetails,
}: {
  event: EventDTO;
  now: Date;
  onBook: (event: EventDTO) => void;
  onDetails?: (event: EventDTO) => void;
}) {
  const state = getBookability(event, now);
  const fewSeatsLeft = state === 'available' && event.seatsAvailable <= 5;

  const buttonLabel =
    state === 'started' ? 'Started' : state === 'sold-out' ? 'Sold out' : 'Book';

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow duration-150 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone={CATEGORY_TONES[event.category]}>{event.category}</Badge>
            {fewSeatsLeft && <Badge tone="amber">Few seats left</Badge>}
            {state === 'sold-out' && <Badge tone="rose">Sold out</Badge>}
          </div>
          <span className="text-xs font-mono font-semibold text-slate-500">{event.code}</span>
        </div>

        <h2 className="text-lg font-bold text-slate-900 leading-snug mb-3">{event.name}</h2>

        <dl className="space-y-2 text-sm text-slate-600">
          <div className="flex items-start gap-2">
            <svg className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.976.544l.062.029.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" clipRule="evenodd" />
            </svg>
            <dd className="line-clamp-1">{event.venue}</dd>
          </div>
          <div className="flex items-start gap-2">
            <svg className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75z" clipRule="evenodd" />
            </svg>
            <dd>{formatLocalDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4 text-indigo-600 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M5.5 3A2.5 2.5 0 003 5.5v2.879a2.5 2.5 0 00.732 1.767l6.5 6.5a2.5 2.5 0 003.536 0l2.878-2.878a2.5 2.5 0 000-3.536l-6.5-6.5A2.5 2.5 0 008.38 3H5.5zM6 7a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
              <dd className="font-bold text-slate-900">{formatInr(event.ticketPrice)}</dd>
            </div>
            <dd className="text-xs font-medium text-slate-500">
              {event.seatsAvailable} of {event.totalSeats} left
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <Button
          fullWidth
          disabled={state !== 'available'}
          onClick={() => onBook(event)}
        >
          {buttonLabel}
        </Button>
        {onDetails && (
          <Button variant="secondary" onClick={() => onDetails(event)}>
            Details
          </Button>
        )}
      </div>
    </article>
  );
}
