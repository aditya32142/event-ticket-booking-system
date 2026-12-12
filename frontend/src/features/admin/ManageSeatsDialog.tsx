import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/client';
import {
  configureEventSeatLayout,
  getEventSeats,
  updateEventSeatsStatus,
} from '../../api/eventsApi';
import type { EventDTO, EventSeatDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { formatInr } from '../../lib/money';

interface TierDraft {
  name: string;
  price: string;
  color: string;
  rowsText: string;
  seatsPerRow: string;
}

const DEFAULT_TIERS: TierDraft[] = [
  { name: 'Regular', price: '499', color: '#64748b', rowsText: 'A, B', seatsPerRow: '6' },
  { name: 'Silver', price: '999', color: '#6366f1', rowsText: 'C, D', seatsPerRow: '6' },
  { name: 'Gold', price: '1999', color: '#d97706', rowsText: 'E', seatsPerRow: '6' },
];

export function ManageSeatsDialog({
  event,
  onClose,
}: {
  event: EventDTO | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [tiers, setTiers] = useState<TierDraft[]>(DEFAULT_TIERS);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const seatsQuery = useQuery({
    queryKey: ['events', event?.id, 'seats'],
    queryFn: () => getEventSeats(event!.id),
    enabled: Boolean(event),
  });

  useEffect(() => {
    if (!event) return;
    setSelectedSeatIds([]);
    setFormError(null);
  }, [event]);

  useEffect(() => {
    const data = seatsQuery.data;
    if (!data || data.categories.length === 0) {
      setTiers(DEFAULT_TIERS);
      return;
    }

    const mapped: TierDraft[] = data.categories.map((cat) => {
      const catSeats = data.seats.filter((s) => s.categoryId === cat.id);
      const uniqueRows = Array.from(new Set(catSeats.map((s) => s.rowLabel)));
      const perRow = uniqueRows.length > 0 ? Math.max(1, Math.round(catSeats.length / uniqueRows.length)) : 6;
      return {
        name: cat.name,
        price: String(cat.price),
        color: cat.color,
        rowsText: uniqueRows.join(', '),
        seatsPerRow: String(perRow),
      };
    });
    setTiers(mapped);
  }, [seatsQuery.data]);

  const layoutMutation = useMutation({
    mutationFn: () => {
      const payload = tiers.map((t) => ({
        name: t.name.trim(),
        price: Number(t.price),
        color: t.color,
        rows: t.rowsText
          .split(',')
          .map((r) => r.trim().toUpperCase())
          .filter(Boolean),
        seatsPerRow: Number(t.seatsPerRow),
      }));
      return configureEventSeatLayout(event!.id, payload);
    },
    onSuccess: (updatedPayload) => {
      queryClient.setQueryData(['events', event!.id, 'seats'], updatedPayload);
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast(`Successfully saved seat layout for ${event!.name}.`);
      onClose();
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : 'Unable to save seat layout.');
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: 'available' | 'blocked') =>
      updateEventSeatsStatus(event!.id, selectedSeatIds, status),
    onSuccess: (updatedPayload, status) => {
      queryClient.setQueryData(['events', event!.id, 'seats'], updatedPayload);
      showToast(`Updated ${selectedSeatIds.length} seat(s) to ${status}.`);
      setSelectedSeatIds([]);
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : 'Unable to update seat status.');
    },
  });

  const seats = useMemo(() => seatsQuery.data?.seats ?? [], [seatsQuery.data]);
  const hasBookedSeats = seats.some((s) => s.status === 'booked');

  const groupedRows = useMemo(() => {
    const map = new Map<string, EventSeatDTO[]>();
    for (const s of seats) {
      const arr = map.get(s.rowLabel) ?? [];
      arr.push(s);
      map.set(s.rowLabel, arr);
    }
    return Array.from(map.entries());
  }, [seats]);

  if (!event) return null;

  function handleSaveLayout(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    for (const tier of tiers) {
      if (!tier.name.trim() || Number.isNaN(Number(tier.price)) || Number(tier.price) < 0) {
        setFormError('Each seat category requires a valid name and non-negative price.');
        return;
      }
      const rows = tier.rowsText
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean);
      const count = Number(tier.seatsPerRow);
      if (rows.length === 0 || !Number.isInteger(count) || count < 1 || count > 50) {
        setFormError('Each category requires at least one row label and 1–50 seats per row.');
        return;
      }
    }
    layoutMutation.mutate();
  }

  return (
    <Modal
      open={event !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="xl"
      title={`Manage seats — ${event.name}`}
      description="Configure tiered seat categories and prices, or block and unblock individual seats."
    >
      <div className="space-y-6">
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {formError}
          </div>
        )}

        {/* Configure Tiers & Rows */}
        <form onSubmit={handleSaveLayout} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Seat Categories &amp; Layout</h3>
              <p className="text-xs text-slate-500">
                {hasBookedSeats
                  ? 'Seats are already booked for this event; layout replacement is locked. Block or unblock seats below.'
                  : 'Define categories (Regular, Silver, Gold, etc.), prices, row letters, and seats per row.'}
              </p>
            </div>
            {!hasBookedSeats && (
              <Button
                type="button"
                variant="secondary"
                className="px-3 py-1.5 text-xs"
                onClick={() =>
                  setTiers((prev) => [
                    ...prev,
                    { name: 'VIP', price: '2999', color: '#7c3aed', rowsText: 'F', seatsPerRow: '6' },
                  ])
                }
              >
                + Add Tier
              </Button>
            )}
          </div>

          <div className="space-y-2.5">
            {tiers.map((tier, idx) => (
              <div
                key={idx}
                className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end rounded-lg border border-slate-200 bg-white p-3"
              >
                <Input
                  label="Category"
                  value={tier.name}
                  disabled={hasBookedSeats}
                  onChange={(e) =>
                    setTiers((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                    )
                  }
                />
                <Input
                  label="Price (₹)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={tier.price}
                  disabled={hasBookedSeats}
                  onChange={(e) =>
                    setTiers((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, price: e.target.value } : item)),
                    )
                  }
                />
                <Input
                  label="Rows (e.g. A, B)"
                  value={tier.rowsText}
                  disabled={hasBookedSeats}
                  onChange={(e) =>
                    setTiers((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, rowsText: e.target.value } : item,
                      ),
                    )
                  }
                />
                <Input
                  label="Seats / row"
                  type="number"
                  min="1"
                  max="50"
                  value={tier.seatsPerRow}
                  disabled={hasBookedSeats}
                  onChange={(e) =>
                    setTiers((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, seatsPerRow: e.target.value } : item,
                      ),
                    )
                  }
                />
                <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
                  Color
                  <input
                    type="color"
                    value={tier.color}
                    disabled={hasBookedSeats}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, color: e.target.value } : item,
                        ),
                      )
                    }
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white p-1 cursor-pointer"
                  />
                </label>
                {!hasBookedSeats && tiers.length > 1 && (
                  <Button
                    type="button"
                    variant="secondary"
                    className="px-2.5 py-2 text-xs"
                    onClick={() => setTiers((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
          </div>

          {!hasBookedSeats && (
            <div className="flex justify-end">
              <Button type="submit" disabled={layoutMutation.isPending}>
                {layoutMutation.isPending ? 'Saving...' : 'Save Seat Layout'}
              </Button>
            </div>
          )}
        </form>

        {/* Block / Unblock Individual Seats */}
        {seats.length > 0 && (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Block or Unblock Seats</h3>
                <p className="text-xs text-slate-500">
                  Select non-booked seats below to toggle availability ({selectedSeatIds.length} selected).
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={selectedSeatIds.length === 0 || statusMutation.isPending}
                  onClick={() => statusMutation.mutate('available')}
                  className="px-3 py-1.5 text-xs"
                >
                  Unblock Selected
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  disabled={selectedSeatIds.length === 0 || statusMutation.isPending}
                  onClick={() => statusMutation.mutate('blocked')}
                  className="px-3 py-1.5 text-xs"
                >
                  Block Selected
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-slate-300 bg-white inline-block" /> Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-amber-300 bg-amber-100 inline-block" /> Blocked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-slate-200 bg-slate-200 inline-block" /> Booked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-violet-600 bg-violet-600 inline-block" /> Selected
              </span>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {groupedRows.map(([rowLabel, rowSeats]) => (
                <div key={rowLabel} className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="slate">{rowLabel}</Badge>
                  <span className="text-[11px] text-slate-500 mr-1">
                    {rowSeats[0]?.categoryName} ({formatInr(rowSeats[0]?.price ?? 0)})
                  </span>
                  {rowSeats.map((s) => {
                    const selected = selectedSeatIds.includes(s.id);
                    const isBooked = s.status === 'booked';
                    return (
                      <button
                        key={s.id}
                        type="button"
                        data-status={s.status}
                        title={`${s.seatLabel} — ${s.status}`}
                        disabled={isBooked}
                        onClick={() =>
                          setSelectedSeatIds((prev) =>
                            prev.includes(s.id)
                              ? prev.filter((id) => id !== s.id)
                              : [...prev, s.id],
                          )
                        }
                        className={`px-2 py-1 rounded text-xs font-bold border ${
                          isBooked
                            ? 'bg-slate-200 text-slate-500 border-slate-200 cursor-not-allowed'
                            : selected
                              ? 'bg-violet-600 text-white border-violet-600 cursor-pointer'
                              : s.status === 'blocked'
                                ? 'bg-amber-100 text-amber-800 border-amber-300 cursor-pointer'
                                : 'bg-white text-slate-800 border-slate-300 hover:border-violet-400 cursor-pointer'
                        }`}
                      >
                        {s.seatLabel}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
