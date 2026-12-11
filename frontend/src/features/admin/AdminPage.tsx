import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listUpcomingEvents, searchEvents } from '../../api/eventsApi';
import type { EventDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { formatLocalDateTime } from '../../lib/dates';
import { formatInrNumeric } from '../../lib/money';
import { AddSeatsDialog } from './AddSeatsDialog';
import { DeleteEventDialog } from './DeleteEventDialog';
import { EventFormDialog } from './EventFormDialog';

export function AdminPage() {
  const [includeStarted, setIncludeStarted] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventDTO | null>(null);
  const [addSeatsTarget, setAddSeatsTarget] = useState<EventDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventDTO | null>(null);

  const query = useQuery({
    queryKey: ['events', 'admin', includeStarted],
    queryFn: () =>
      includeStarted
        ? searchEvents({ dateFrom: '2000-01-01T00:00:00.000Z' })
        : listUpcomingEvents(),
  });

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create events, update event metadata, add seat inventory, or delete unused events.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeStarted}
              onChange={(e) => setIncludeStarted(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Include started events
          </label>
          <Button type="button" onClick={openCreateDialog}>
            + Create Event
          </Button>
        </div>
      </div>

      {query.isLoading && (
        <div className="space-y-3" aria-label="Loading admin events">
          {Array.from({ length: 4 }, (_, idx) => (
            <div
              key={idx}
              className="h-20 rounded-xl border border-slate-200 bg-white animate-pulse"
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

      {query.isSuccess && query.data.length === 0 && (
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

      {query.isSuccess && query.data.length > 0 && (
        <>
          {/* Mobile card stack (< 768px) */}
          <div className="md:hidden space-y-3">
            {query.data.map((event) => (
              <div
                key={event.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono font-semibold text-slate-500">
                      {event.code}
                    </span>
                    <h2 className="text-base font-bold text-slate-900">{event.name}</h2>
                  </div>
                  <Badge tone="slate">{event.category}</Badge>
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
            ))}
          </div>

          {/* Desktop table (>= 768px) */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {query.data.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-600 whitespace-nowrap">
                      {event.code}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{event.name}</p>
                      <p className="text-xs text-slate-500">{event.venue}</p>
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
                    <td className="px-4 py-3.5 font-medium text-slate-700 whitespace-nowrap">
                      {event.seatsAvailable} / {event.totalSeats}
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
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <EventFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        event={editingEvent}
      />

      <AddSeatsDialog
        event={addSeatsTarget}
        onClose={() => setAddSeatsTarget(null)}
      />

      <DeleteEventDialog
        event={deleteTarget}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
