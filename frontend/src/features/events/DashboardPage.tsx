import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  listUpcomingEvents,
  searchEvents,
  type EventSearchFilters,
} from '../../api/eventsApi';
import type { EventDTO } from '../../api/types';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { CardSkeletonGrid } from '../../components/Skeleton';
import { getBookability } from '../../lib/bookability';
import { useNow } from '../../lib/useNow';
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

export function DashboardPage() {
  const now = useNow(30_000);
  const [filters, setFilters] = useState<EventSearchFilters>({});
  const [selectedBookEvent, setSelectedBookEvent] = useState<EventDTO | null>(null);
  const [selectedDetailsEvent, setSelectedDetailsEvent] = useState<EventDTO | null>(null);

  const isFiltered = useMemo(() => hasActiveFilters(filters), [filters]);

  const query = useQuery({
    queryKey: ['events', isFiltered ? filters : 'upcoming'],
    queryFn: () => (isFiltered ? searchEvents(filters) : listUpcomingEvents()),
  });

  const detailsState = selectedDetailsEvent
    ? getBookability(selectedDetailsEvent, now)
    : 'available';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Explore Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse live concerts, conferences, sports matches, and theatre shows.
          </p>
        </div>
      </div>

      <FilterBar
        filters={filters}
        onApply={(next) => setFilters(next)}
        onClear={() => setFilters({})}
      />

      {query.isLoading && <CardSkeletonGrid />}

      {query.isError && (
        <ErrorState
          message={query.error instanceof Error ? query.error.message : 'Failed to load events'}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.isSuccess && query.data.length === 0 && (
        <EmptyState
          title="No matching events found"
          description={
            isFiltered
              ? 'Try adjusting or clearing your filters to see more upcoming events.'
              : 'There are no upcoming events scheduled right now.'
          }
          action={
            isFiltered ? (
              <Button variant="secondary" onClick={() => setFilters({})}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      )}

      {query.isSuccess && query.data.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {query.data.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              now={now}
              onBook={setSelectedBookEvent}
              onDetails={setSelectedDetailsEvent}
            />
          ))}
        </div>
      )}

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
          if (!open) setSelectedDetailsEvent(null);
        }}
        onBook={setSelectedBookEvent}
        bookDisabled={detailsState !== 'available'}
        bookLabel={
          detailsState === 'started'
            ? 'Started'
            : detailsState === 'sold-out'
              ? 'Sold out'
              : 'Book'
        }
      />
    </div>
  );
}
