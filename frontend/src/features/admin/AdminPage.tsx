import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listUpcomingEvents, searchEvents } from '../../api/eventsApi';
import type { EventCategory, EventDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { formatLocalDateTime } from '../../lib/dates';
import { assignUniqueEventMedia } from '../../lib/eventMedia';
import { formatInrNumeric } from '../../lib/money';
import { AddSeatsDialog } from './AddSeatsDialog';
import { DeleteEventDialog } from './DeleteEventDialog';
import { EventFormDialog } from './EventFormDialog';
import { ManageSeatsDialog } from './ManageSeatsDialog';
import { TicketCheckInDialog } from './TicketCheckInDialog';

const CATEGORY_TABS: Array<{ value: '' | EventCategory; label: string }> = [
  { value: '', label: 'All' },
  { value: 'concert', label: 'Concert' },
  { value: 'conference', label: 'Conference' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

export function AdminPage() {
  const [includeStarted, setIncludeStarted] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'' | EventCategory>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventDTO | null>(null);
  const [addSeatsTarget, setAddSeatsTarget] = useState<EventDTO | null>(null);
  const [manageSeatsTarget, setManageSeatsTarget] = useState<EventDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventDTO | null>(null);

  const query = useQuery({
    queryKey: ['events', 'admin', includeStarted],
    queryFn: () =>
      includeStarted
        ? searchEvents({ dateFrom: '2000-01-01T00:00:00.000Z' })
        : listUpcomingEvents(),
  });

  const allEvents = useMemo(() => query.data ?? [], [query.data]);

  const stats = useMemo(() => {
    const totalCapacity = allEvents.reduce((sum, e) => sum + e.totalSeats, 0);
    const totalAvailable = allEvents.reduce((sum, e) => sum + e.seatsAvailable, 0);
    const totalBooked = Math.max(0, totalCapacity - totalAvailable);
    const soldOutCount = allEvents.filter((e) => e.seatsAvailable === 0).length;
    return { totalEvents: allEvents.length, totalAvailable, totalBooked, soldOutCount };
  }, [allEvents]);

  const filteredEvents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allEvents.filter((event) => {
      if (categoryFilter && event.category !== categoryFilter) return false;
      if (
        q &&
        !event.name.toLowerCase().includes(q) &&
        !event.code.toLowerCase().includes(q) &&
        !event.venue.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allEvents, categoryFilter, searchTerm]);

  const adminMediaMap = useMemo(
    () => assignUniqueEventMedia(filteredEvents),
    [filteredEvents],
  );

  function openCreateDialog() {
    setEditingEvent(null);
    setFormOpen(true);
  }

  function openEditDialog(event: EventDTO) {
    setEditingEvent(event);
    setFormOpen(true);
  }

  return (
    <div className="space-y-6">
      {/* Admin Header Banner */}
      <section className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-white via-violet-50/45 to-indigo-50/75 p-6 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-indigo-100 border border-indigo-200 px-2.5 py-0.5 text-xs font-bold text-indigo-700 mb-2">
            Admin Management
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create events, update schedules, expand seat inventory, or retire unused listings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 cursor-pointer shadow-2xs">
            <input
              type="checkbox"
              checked={includeStarted}
              onChange={(e) => setIncludeStarted(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
            />
            Include started events
          </label>
          <Button type="button" variant="secondary" onClick={() => setCheckInOpen(true)}>
            Verify Ticket / QR
          </Button>
          <Button type="button" onClick={openCreateDialog}>
            + Create Event
          </Button>
        </div>
      </section>

      {/* Admin Inventory KPIs */}
      {query.isSuccess && (
        <section aria-label="Admin inventory statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Listed Events
            </p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.totalEvents}</p>
            <p className="mt-1 text-xs text-slate-500">
              {includeStarted ? 'Including past shows' : 'Upcoming active catalog'}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Seats Available
            </p>
            <p className="mt-2 text-2xl font-extrabold text-violet-700">{stats.totalAvailable}</p>
            <p className="mt-1 text-xs text-slate-500">Open inventory left</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Seats Booked
            </p>
            <p className="mt-2 text-2xl font-extrabold text-indigo-700">{stats.totalBooked}</p>
            <p className="mt-1 text-xs text-slate-500">Confirmed attendee seats</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Sold Out Shows
            </p>
            <p className="mt-2 text-2xl font-extrabold text-rose-600">{stats.soldOutCount}</p>
            <p className="mt-1 text-xs text-slate-500">Ready for Add seats</p>
          </div>
        </section>
      )}

      {/* Quick Filter Controls */}
      {query.isSuccess && allEvents.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter admin events by category">
            {CATEGORY_TABS.map((tab) => {
              const active = categoryFilter === tab.value;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => setCategoryFilter(tab.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-violet-600 text-white border-violet-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-violet-300'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <div className="w-full lg:w-72">
            <input
              type="search"
              aria-label="Filter events by code, name, or venue"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by code, event, or venue..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"
            />
          </div>
        </div>
      )}

      {query.isLoading && (
        <div className="space-y-3" aria-label="Loading admin events">
          {Array.from({ length: 4 }, (_, idx) => (
            <div
              key={idx}
              className="h-20 rounded-2xl border border-slate-200 bg-white animate-pulse"
            />
          ))}
        </div>
      )}

      {query.isError && (
        <ErrorState
          message={query.error instanceof Error ? query.error.message : 'Failed to load events'}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.isSuccess && allEvents.length === 0 && (
        <EmptyState
          title="No events found"
          description={
            includeStarted
              ? 'No events have been created yet.'
              : 'No upcoming events found. Try enabling "Include started events" or create a new event.'
          }
          action={
            <Button type="button" onClick={openCreateDialog}>
              + Create Event
            </Button>
          }
        />
      )}

      {query.isSuccess && allEvents.length > 0 && filteredEvents.length === 0 && (
        <EmptyState
          title="No events match your search"
          description="Clear your search text or switch back to All categories."
          action={
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setCategoryFilter('');
                setSearchTerm('');
              }}
            >
              Reset table filter
            </Button>
          }
        />
      )}

      {query.isSuccess && filteredEvents.length > 0 && (
        <>
          {/* Mobile card stack (< 768px) */}
          <div className="md:hidden space-y-3">
            {filteredEvents.map((event) => {
              const media = adminMediaMap.get(event.id)!;
              return (
                <div
                  key={event.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={media.src}
                      alt={media.alt}
                      className="h-14 w-20 rounded-lg object-cover shrink-0 bg-slate-200"
                      loading="lazy"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-semibold text-slate-500">
                          {event.code}
                        </span>
                        <Badge tone="slate">{event.category}</Badge>
                      </div>
                      <h2 className="text-base font-bold text-slate-900 truncate mt-0.5">
                        {event.name}
                      </h2>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">
                    {event.venue} · {formatLocalDateTime(event.dateTime)}
                  </p>
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-800">
                    <span>{formatInrNumeric(event.ticketPrice)}</span>
                    <span>
                      {event.seatsAvailable} / {event.totalSeats} seats
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                    <Button
                      type="button"
                      variant="secondary"
                      className="px-3 py-1.5 text-xs"
                      onClick={() => openEditDialog(event)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="px-3 py-1.5 text-xs"
                      onClick={() => setManageSeatsTarget(event)}
                    >
                      Manage seats
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="px-3 py-1.5 text-xs"
                      onClick={() => setAddSeatsTarget(event)}
                    >
                      Add seats
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      className="px-3 py-1.5 text-xs"
                      onClick={() => setDeleteTarget(event)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop table (>= 768px) */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">Code</th>
                  <th className="px-4 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Date &amp; Time</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Seats</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredEvents.map((event) => {
                  const media = adminMediaMap.get(event.id)!;
                  const pctAvailable =
                    event.totalSeats > 0
                      ? Math.round((event.seatsAvailable / event.totalSeats) * 100)
                      : 0;
                  return (
                    <tr key={event.id} className="hover:bg-violet-50/35 transition-colors">
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-600 whitespace-nowrap">
                        {event.code}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={media.src}
                            alt={media.alt}
                            className="h-10 w-16 rounded-lg object-cover shrink-0 bg-slate-200"
                            loading="lazy"
                          />
                          <div>
                            <p className="font-semibold text-slate-900">{event.name}</p>
                            <p className="text-xs text-slate-500">{event.venue}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Badge tone="slate">{event.category}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                        {formatLocalDateTime(event.dateTime)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        {formatInrNumeric(event.ticketPrice)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-semibold text-slate-700">
                          {event.seatsAvailable} / {event.totalSeats}
                        </span>
                        <div className="mt-1.5 h-1.5 w-24 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              event.seatsAvailable === 0 ? 'bg-rose-500' : 'bg-violet-600'
                            }`}
                            style={{ width: `${pctAvailable}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            className="px-3 py-1.5 text-xs"
                            onClick={() => openEditDialog(event)}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            className="px-3 py-1.5 text-xs"
                            onClick={() => setManageSeatsTarget(event)}
                          >
                            Manage seats
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            className="px-3 py-1.5 text-xs"
                            onClick={() => setAddSeatsTarget(event)}
                          >
                            Add seats
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            className="px-3 py-1.5 text-xs"
                            onClick={() => setDeleteTarget(event)}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <EventFormDialog open={formOpen} onOpenChange={setFormOpen} event={editingEvent} />
      <TicketCheckInDialog open={checkInOpen} onOpenChange={setCheckInOpen} />
      <ManageSeatsDialog event={manageSeatsTarget} onClose={() => setManageSeatsTarget(null)} />
      <AddSeatsDialog event={addSeatsTarget} onClose={() => setAddSeatsTarget(null)} />
      <DeleteEventDialog event={deleteTarget} onClose={() => setDeleteTarget(null)} />
    </div>
  );
}
