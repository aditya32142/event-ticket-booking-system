import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { listMyBookings } from '../../api/bookingsApi';
import {
  listUpcomingEvents,
  searchEvents,
  type EventSearchFilters,
} from '../../api/eventsApi';
import type { EventCategory, EventDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { HeroCarousel } from '../../components/HeroCarousel';
import { CardSkeletonGrid } from '../../components/Skeleton';
import { getBookability } from '../../lib/bookability';
import { formatLocalDateTime } from '../../lib/dates';
import { getEventMedia } from '../../lib/eventMedia';
import { formatInr } from '../../lib/money';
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

export function DashboardPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const now = useNow(30_000);

  const initialCat = searchParams.get('category');
  const validInitialCat: EventCategory | '' =
    initialCat && ['concert', 'conference', 'sports', 'theatre'].includes(initialCat)
      ? (initialCat as EventCategory)
      : '';

  const [filters, setFilters] = useState<EventSearchFilters>(() =>
    validInitialCat ? { category: validInitialCat } : {},
  );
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

  const bookingsQuery = useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: listMyBookings,
    enabled: Boolean(user),
  });

  const bookings = useMemo(() => bookingsQuery.data ?? [], [bookingsQuery.data]);
  const confirmedBookings = useMemo(
    () => bookings.filter((b) => b.status === 'confirmed'),
    [bookings],
  );
  const totalSpent = useMemo(
    () => confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0),
    [confirmedBookings],
  );

  const nextConfirmedBooking = useMemo(() => {
    const upcoming = confirmedBookings.filter(
      (b) => new Date(b.event.dateTime).getTime() > now.getTime(),
    );
    upcoming.sort(
      (a, b) => new Date(a.event.dateTime).getTime() - new Date(b.event.dateTime).getTime(),
    );
    return upcoming[0] ?? null;
  }, [confirmedBookings, now]);

  const nextSpotlightMedia = nextConfirmedBooking
    ? getEventMedia({
        id: nextConfirmedBooking.eventId,
        code: nextConfirmedBooking.event.code,
        name: nextConfirmedBooking.event.name,
        category: nextConfirmedBooking.event.category,
      })
    : null;

  const detailsState = selectedDetailsEvent
    ? getBookability(selectedDetailsEvent, now)
    : 'available';

  return (
    <div className="space-y-8">
      {/* FundayOption-inspired Welcome Card */}
      <section className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-white via-violet-50/45 to-indigo-50/75 p-6 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              Verified {user?.role === 'admin' ? 'Admin' : 'Customer'} Account
            </span>
            <span className="inline-flex items-center rounded-full bg-violet-100 border border-violet-200 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
              Live Seat Sync
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Welcome back{user?.name ? `, ${user.name}` : ''}!
          </h1>
          <p className="text-sm text-slate-600">
            Track your active passes, upcoming schedule, and explore live events across every city.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="#explore-events"
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:from-violet-500 hover:to-indigo-500 transition-all"
          >
            Explore Events
          </a>
          <Link
            to="/bookings"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            My Bookings
          </Link>
        </div>
      </section>

      {/* Live Booking & Event KPI Cards */}
      <section aria-label="Booking statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Bookings
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{bookings.length}</p>
          <p className="mt-1 text-xs text-slate-500">All-time reservations</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Confirmed Passes
          </p>
          <p className="mt-2 text-2xl font-extrabold text-violet-700">
            {confirmedBookings.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active reservations</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Upcoming Events
          </p>
          <p className="mt-2 text-2xl font-extrabold text-indigo-700">
            {query.data?.length ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">Live bookable shows</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Confirmed Spend
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{formatInr(totalSpent)}</p>
          <p className="mt-1 text-xs text-slate-500">Snapshot-protected prices</p>
        </div>
      </section>

      {/* Next Upcoming Event Spotlight + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Your Next Upcoming Event
            </h2>
            <Link to="/bookings" className="text-xs font-semibold text-violet-700 hover:text-violet-800">
              View all bookings →
            </Link>
          </div>

          {nextConfirmedBooking && nextSpotlightMedia ? (
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-center">
              <div
                className={`sm:col-span-2 relative aspect-[16/10] rounded-xl overflow-hidden bg-gradient-to-br ${nextSpotlightMedia.gradient}`}
              >
                <img
                  src={nextSpotlightMedia.src}
                  alt={nextSpotlightMedia.alt}
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-2.5 left-2.5 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-white">
                  {nextConfirmedBooking.event.code}
                </span>
              </div>

              <div className="sm:col-span-3 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="emerald">Upcoming Pass</Badge>
                  <span className="text-xs font-semibold text-slate-500 capitalize">
                    {nextConfirmedBooking.event.category}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                  {nextConfirmedBooking.event.name}
                </h3>
                <p className="text-sm text-slate-600">{nextConfirmedBooking.event.venue}</p>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      Date
                    </span>
                    <span className="text-xs font-semibold text-slate-800 line-clamp-1">
                      {formatLocalDateTime(nextConfirmedBooking.event.dateTime)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      Tickets
                    </span>
                    <span className="text-xs font-semibold text-slate-800">
                      {nextConfirmedBooking.tickets} {nextConfirmedBooking.tickets === 1 ? 'seat' : 'seats'}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      Total
                    </span>
                    <span className="text-xs font-bold text-violet-700">
                      {formatInr(nextConfirmedBooking.totalPrice)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-violet-200 bg-violet-50/40 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-slate-900">No upcoming passes reserved yet</p>
                <p className="text-xs text-slate-600 mt-1">
                  Browse the live upcoming events below to lock your tickets in seconds.
                </p>
              </div>
              <a
                href="#explore-events"
                className="inline-flex items-center rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 shrink-0"
              >
                Browse Upcoming Shows
              </a>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Recent Activity</h2>
            {bookings.length === 0 ? (
              <p className="text-sm text-slate-500">
                Your recent ticket bookings and cancellations will appear here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {bookings.slice(0, 3).map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {b.event.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {b.tickets} {b.tickets === 1 ? 'ticket' : 'tickets'} · {formatInr(b.totalPrice)}
                      </p>
                    </div>
                    <Badge tone={b.status === 'confirmed' ? 'emerald' : 'slate'}>
                      {b.status === 'confirmed' ? 'Active' : 'Void'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
          <Link
            to="/account"
            className="text-xs font-semibold text-violet-700 hover:text-violet-800 pt-2 border-t border-slate-100"
          >
            Manage My Account &amp; Profile →
          </Link>
        </div>
      </section>

      {/* Promotional Highlights Carousel */}
      <HeroCarousel
        compact
        onSelectCategory={(cat) => {
          setFilters((prev) => ({ ...prev, category: cat }));
          document.getElementById('explore-events')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Live Event Discovery Section */}
      <section id="explore-events" aria-label="Explore Upcoming Events" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Explore Upcoming Events
            </h2>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
          if (!open) setSelectedDetailsEvent(null);
        }}
        onBook={setSelectedBookEvent}
        bookDisabled={detailsState !== 'available'}
        bookLabel={
          detailsState === 'started' ? 'Started' : detailsState === 'sold-out' ? 'Sold out' : 'Book'
        }
      />
    </div>
  );
}
