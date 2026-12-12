import type { EventDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EventImage } from '../../components/EventImage';
import { getBookability } from '../../lib/bookability';
import { formatLocalDateTime } from '../../lib/dates';
import { getEventMedia, type EventMediaItem } from '../../lib/eventMedia';
import { formatInr } from '../../lib/money';

const CATEGORY_TONES: Record<string, 'indigo' | 'sky' | 'emerald' | 'amber' | 'slate'> = {
  concert: 'indigo',
  conference: 'sky',
  sports: 'emerald',
  theatre: 'amber',
  comedy: 'amber',
};

export function EventCard({
  event,
  now,
  mediaOverride,
  isFollowing,
  followPending,
  onToggleFollow,
  onBook,
  onDetails,
  priority = false,
}: {
  event: EventDTO;
  now: Date;
  mediaOverride?: EventMediaItem;
  isFollowing?: boolean;
  followPending?: boolean;
  onToggleFollow?: (event: EventDTO) => void;
  onBook: (event: EventDTO) => void;
  onDetails?: (event: EventDTO) => void;
  priority?: boolean;
}) {
  const state = getBookability(event, now);
  const fewSeatsLeft = state === 'available' && event.seatsAvailable <= 5;
  const media = mediaOverride ?? getEventMedia(event);

  const buttonLabel =
    state === 'started' ? 'Started' : state === 'sold-out' ? 'Sold out' : 'Book';

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-violet-200">
      <div>
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <EventImage
            src={media.src}
            fallbackSrc={media.fallbackSrc}
            alt={media.alt}
            gradient={media.gradient}
            priority={priority}
            className="h-full w-full"
            imgClassName="transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
          <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
            <Badge tone={CATEGORY_TONES[event.category] ?? 'indigo'}>{event.category}</Badge>
            {fewSeatsLeft && <Badge tone="amber">Few seats left</Badge>}
            {state === 'sold-out' && <Badge tone="rose">Sold out</Badge>}
          </div>
          <span className="absolute bottom-2.5 right-3 rounded-md bg-slate-950/70 px-2 py-0.5 text-[11px] font-mono font-semibold text-white backdrop-blur-xs">
            {event.code}
          </span>
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900 leading-snug">{event.name}</h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
                by {event.organizerName ?? 'Eventix Live'}
              </p>
            </div>
            {onToggleFollow && (
              <button
                type="button"
                aria-pressed={Boolean(isFollowing)}
                aria-label={isFollowing ? `Unfollow ${event.name}` : `Follow ${event.name}`}
                disabled={followPending}
                onClick={() => onToggleFollow(event)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                  isFollowing
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-violet-400 hover:text-violet-700'
                }`}
              >
                {isFollowing ? 'Following' : '+ Follow'}
              </button>
            )}
          </div>

          <dl className="space-y-2 text-sm text-slate-600">
            <div className="flex items-start gap-2">
              <svg className="h-4 w-4 text-violet-600 mt-0.5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.976.544l.062.029.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" clipRule="evenodd" />
              </svg>
              <dd className="line-clamp-1">{event.venue}</dd>
            </div>
            <div className="flex items-start gap-2">
              <svg className="h-4 w-4 text-violet-600 mt-0.5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75z" clipRule="evenodd" />
              </svg>
              <dd>{formatLocalDateTime(event.dateTime)}</dd>
            </div>
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg className="h-4 w-4 text-violet-600 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M5.5 3A2.5 2.5 0 003 5.5v2.879a2.5 2.5 0 00.732 1.767l6.5 6.5a2.5 2.5 0 003.536 0l2.878-2.878a2.5 2.5 0 000-3.536l-6.5-6.5A2.5 2.5 0 008.38 3H5.5zM6 7a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                  </svg>
                  <dd className="font-bold text-slate-900">
                    {event.seatTiers && event.seatTiers.length > 0
                      ? `Tickets from ${formatInr(event.startingPrice ?? event.ticketPrice)}`
                      : formatInr(event.ticketPrice)}
                  </dd>
                </div>
                <dd className="text-xs font-medium text-slate-500">
                  {event.seatsAvailable} of {event.totalSeats} left
                </dd>
              </div>
              {event.seatTiers && event.seatTiers.length > 0 && (
                <div className="flex flex-wrap gap-1.5" aria-label="Seat tier pricing">
                  {event.seatTiers.slice(0, 3).map((tier) => {
                    const soldOut = tier.availableCount === 0;
                    return (
                      <span
                        key={tier.id}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                          soldOut
                            ? 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                            : 'border-violet-200/80 bg-violet-50/70 text-slate-700'
                        }`}
                      >
                        <span>{tier.name}</span>
                        <span>{soldOut ? 'Sold out' : formatInr(tier.price)}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </dl>
        </div>
      </div>

      <div className="px-5 pb-5 flex items-center gap-2">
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
