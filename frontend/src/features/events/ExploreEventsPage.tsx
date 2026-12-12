import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  listUpcomingEvents,
  searchEvents,
  type EventSearchFilters,
} from '../../api/eventsApi';
import {
  followEvent,
  followOrganizer,
  listMyFollows,
  unfollowEvent,
  unfollowOrganizer,
} from '../../api/followsApi';
import type { EventCategory, EventDTO } from '../../api/types';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { HeroCarousel } from '../../components/HeroCarousel';
import { CardSkeletonGrid } from '../../components/Skeleton';
import { useToast } from '../../components/Toast';
import { getBookability } from '../../lib/bookability';
import { assignUniqueEventMedia } from '../../lib/eventMedia';
import { useNow } from '../../lib/useNow';
import { useAuth } from '../auth/AuthContext';
import { BookDialog } from './BookDialog';
import { EventCard } from './EventCard';
import { EventDetailsDialog } from './EventDetailsDialog';
import { FilterBar } from './FilterBar';

function hasActiveFilters(filters: EventSearchFilters): boolean {
  return Boolean(
    filters.name?.trim() ||
      filters.venue?.trim() ||
      filters.category ||
      filters.dateFrom ||
      filters.dateTo ||
      filters.minPrice?.trim() ||
      filters.maxPrice?.trim(),
  );
}

export function ExploreEventsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const now = useNow(30_000);

  const initialCat = searchParams.get('category');
  const validInitialCat: EventCategory | '' =
    initialCat && ['concert', 'conference', 'sports', 'theatre'].includes(initialCat)
      ? (initialCat as EventCategory)
      : '';

  const [filters, setFilters] = useState<EventSearchFilters>(() =>
    validInitialCat ? { category: validInitialCat } : {},
  );
  const [followedOnly, setFollowedOnly] = useState(false);
  const [selectedBookEvent, setSelectedBookEvent] = useState<EventDTO | null>(null);
  const [selectedDetailsEvent, setSelectedDetailsEvent] = useState<EventDTO | null>(null);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat && ['concert', 'conference', 'sports', 'theatre'].includes(paramCat)) {
      setFilters((prev) => ({ ...prev, category: paramCat as EventCategory }));
    }
  }, [searchParams]);

  const isFiltered = useMemo(() => hasActiveFilters(filters), [filters]);

  const query = useQuery({
    queryKey: ['events', isFiltered ? filters : 'upcoming'],
    queryFn: () => (isFiltered ? searchEvents(filters) : listUpcomingEvents()),
  });

  const targetEventId = searchParams.get('eventId');
  useEffect(() => {
    if (!targetEventId || !query.data) return;
    const matched = query.data.find((evt) => evt.id === targetEventId);
    if (matched) {
      setSelectedDetailsEvent(matched);
    }
  }, [targetEventId, query.data]);

  const followsQuery = useQuery({
    queryKey: ['follows'],
    queryFn: listMyFollows,
    enabled: Boolean(user),
  });

  const followedEventSet = useMemo(
    () => new Set(followsQuery.data?.eventIds ?? []),
    [followsQuery.data],
  );
  const followedOrganizerSet = useMemo(
    () => new Set(followsQuery.data?.organizers ?? []),
    [followsQuery.data],
  );

  const eventFollowMutation = useMutation({
    mutationFn: async (target: { event: EventDTO; following: boolean }) =>
      target.following ? unfollowEvent(target.event.id) : followEvent(target.event.id),
    onSuccess: (nextFollows, vars) => {
      queryClient.setQueryData(['follows'], nextFollows);
      showToast(
        vars.following
          ? `Unfollowed ${vars.event.name}`
          : `Following ${vars.event.name} for live updates`,
        'success',
      );
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Unable to update follow status.', 'error');
    },
  });

  const organizerFollowMutation = useMutation({
    mutationFn: async (target: { organizerName: string; following: boolean }) =>
      target.following
        ? unfollowOrganizer(target.organizerName)
        : followOrganizer(target.organizerName),
    onSuccess: (nextFollows, vars) => {
      queryClient.setQueryData(['follows'], nextFollows);
      showToast(
        vars.following
          ? `Unfollowed ${vars.organizerName}`
          : `Following organizer ${vars.organizerName}`,
        'success',
      );
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Unable to update organizer follow.', 'error');
    },
  });

  const displayedEvents = useMemo(() => {
    const raw = query.data ?? [];
    if (!followedOnly) return raw;
    return raw.filter(
      (evt) =>
        followedEventSet.has(evt.id) ||
        followedOrganizerSet.has(evt.organizerName ?? 'Eventix Live'),
    );
  }, [query.data, followedOnly, followedEventSet, followedOrganizerSet]);

  const eventMediaMap = useMemo(
    () => assignUniqueEventMedia(displayedEvents),
    [displayedEvents],
  );

  const detailsState = selectedDetailsEvent
    ? getBookability(selectedDetailsEvent, now)
    : 'available';

  return (
    <div className="space-y-8">
        {/* Promotional Hero Carousel matching Public Homepage */}
        <section className="rounded-3xl bg-gradient-to-b from-violet-50/70 via-white to-slate-50 pt-1 pb-2">
          <HeroCarousel
            onSelectCategory={(category) => {
              setFilters((prev) => ({ ...prev, category }));
              document
                .getElementById('explore-events')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        </section>

        {/* Live Event Discovery Section */}
        <section id="explore-events" aria-label="Explore Upcoming Events" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Explore Upcoming Events
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Browse live concerts, conferences, sports matches, and theatre shows.
              </p>
            </div>

            {user && (
              <button
                type="button"
                aria-pressed={followedOnly}
                onClick={() => setFollowedOnly((v) => !v)}
                className={`self-start sm:self-auto inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                  followedOnly
                    ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-violet-400 hover:text-violet-700'
                }`}
              >
                <span>Followed Only</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    followedOnly ? 'bg-white/20 text-white' : 'bg-violet-100 text-violet-700'
                  }`}
                >
                  {followedEventSet.size + followedOrganizerSet.size}
                </span>
              </button>
            )}
          </div>

          <FilterBar
            filters={filters}
            onApply={(next) => setFilters(next)}
            onClear={() => {
              setFilters({});
              setFollowedOnly(false);
            }}
          />

          {query.isLoading && <CardSkeletonGrid />}

          {query.isError && (
            <ErrorState
              message={query.error instanceof Error ? query.error.message : 'Failed to load events'}
              onRetry={() => void query.refetch()}
            />
          )}

          {query.isSuccess && displayedEvents.length === 0 && (
            <EmptyState
              title={followedOnly ? 'No followed upcoming events' : 'No matching events found'}
              description={
                followedOnly
                  ? 'Follow any event or organizer to track its updates and seat releases here.'
                  : isFiltered
                    ? 'Try adjusting or clearing your filters to see more upcoming events.'
                    : 'There are no upcoming events scheduled right now.'
              }
              action={
                followedOnly ? (
                  <Button variant="secondary" onClick={() => setFollowedOnly(false)}>
                    Show all upcoming events
                  </Button>
                ) : isFiltered ? (
                  <Button variant="secondary" onClick={() => setFilters({})}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          )}

          {query.isSuccess && displayedEvents.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedEvents.map((event, idx) => {
                const isFollowing = followedEventSet.has(event.id);
                return (
                  <EventCard
                    key={event.id}
                    event={event}
                    now={now}
                    priority={idx < 3}
                    mediaOverride={eventMediaMap.get(event.id)}
                    isFollowing={isFollowing}
                    followPending={eventFollowMutation.isPending}
                    onToggleFollow={(evt) =>
                      eventFollowMutation.mutate({ event: evt, following: isFollowing })
                    }
                    onBook={setSelectedBookEvent}
                    onDetails={setSelectedDetailsEvent}
                  />
                );
              })}
            </div>
          )}
        </section>

        <BookDialog
          event={selectedBookEvent}
          open={selectedBookEvent !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedBookEvent(null);
          }}
        />

        <EventDetailsDialog
          event={selectedDetailsEvent}
          open={selectedDetailsEvent !== null}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedDetailsEvent(null);
              if (searchParams.has('eventId')) {
                const next = new URLSearchParams(searchParams);
                next.delete('eventId');
                setSearchParams(next, { replace: true });
              }
            }
          }}
          onBook={setSelectedBookEvent}
          bookDisabled={detailsState !== 'available'}
          bookLabel={
            detailsState === 'started' ? 'Started' : detailsState === 'sold-out' ? 'Sold out' : 'Book'
          }
          isFollowingOrganizer={
            selectedDetailsEvent
              ? followedOrganizerSet.has(selectedDetailsEvent.organizerName ?? 'Eventix Live')
              : false
          }
          followPending={organizerFollowMutation.isPending}
          onToggleOrganizerFollow={(organizerName) =>
            organizerFollowMutation.mutate({
              organizerName,
              following: followedOrganizerSet.has(organizerName),
            })
          }
        />
      </div>
  );
}
