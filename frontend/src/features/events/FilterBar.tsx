import { useState, type FormEvent } from 'react';
import type { EventSearchFilters } from '../../api/eventsApi';
import type { EventCategory } from '../../api/types';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';

const CATEGORIES: Array<{ value: '' | EventCategory; label: string }> = [
  { value: '', label: 'All' },
  { value: 'concert', label: 'Concert' },
  { value: 'conference', label: 'Conference' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

export function FilterBar({
  filters,
  onApply,
  onClear,
}: {
  filters: EventSearchFilters;
  onApply: (next: EventSearchFilters) => void;
  onClear: () => void;
}) {
  const [draft, setDraft] = useState<EventSearchFilters>(filters);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [rangeError, setRangeError] = useState<string | null>(null);

  const validateAndApply = (next: EventSearchFilters) => {
    setRangeError(null);
    if (
      next.minPrice?.trim() &&
      next.maxPrice?.trim() &&
      Number(next.minPrice) > Number(next.maxPrice)
    ) {
      setRangeError('Minimum price cannot exceed maximum price.');
      return;
    }
    if (
      next.dateFrom &&
      next.dateTo &&
      new Date(next.dateFrom).getTime() > new Date(next.dateTo).getTime()
    ) {
      setRangeError('Start date cannot be after end date.');
      return;
    }
    onApply(next);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    validateAndApply(draft);
  };

  const handleClear = () => {
    setDraft({});
    setRangeError(null);
    onClear();
  };

  return (
    <section aria-label="Search and filter events" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category filter">
          {CATEGORIES.map((cat) => {
            const active = (draft.category ?? '') === cat.value;
            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => {
                  const next = { ...draft, category: cat.value };
                  setDraft(next);
                  validateAndApply(next);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold border transition-colors duration-150 ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-300 hover:text-indigo-700'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="md:hidden text-sm font-semibold text-indigo-600"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((o) => !o)}
        >
          {mobileOpen ? 'Hide Filters' : 'Filters'}
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className={`${mobileOpen ? 'grid' : 'hidden md:grid'} grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end`}
      >
        <Input
          label="Event name"
          placeholder="Search by name"
          value={draft.name ?? ''}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
        <Input
          label="Venue"
          placeholder="Search by venue"
          value={draft.venue ?? ''}
          onChange={(e) => setDraft({ ...draft, venue: e.target.value })}
        />
        <Input
          label="Min price"
          type="number"
          min="0"
          step="0.01"
          placeholder="0"
          value={draft.minPrice ?? ''}
          onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })}
        />
        <Input
          label="Max price"
          type="number"
          min="0"
          step="0.01"
          placeholder="5000"
          value={draft.maxPrice ?? ''}
          onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })}
        />
        <Input
          label="From date"
          type="datetime-local"
          value={draft.dateFrom ?? ''}
          onChange={(e) => setDraft({ ...draft, dateFrom: e.target.value })}
        />
        <Input
          label="To date"
          type="datetime-local"
          value={draft.dateTo ?? ''}
          onChange={(e) => setDraft({ ...draft, dateTo: e.target.value })}
        />

        <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-3 pt-1">
          <div>
            {rangeError && (
              <p role="alert" className="text-xs font-semibold text-rose-600">
                {rangeError}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={handleClear}>
              Clear
            </Button>
            <Button type="submit">Apply filters</Button>
          </div>
        </div>
      </form>
    </section>
  );
}
