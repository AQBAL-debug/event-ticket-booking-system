import { useState, type FormEvent } from 'react';
import { CATEGORIES, type SearchFilters } from '../types';

interface Props {
  onSearch: (filters: SearchFilters) => void;
}

const EMPTY: SearchFilters = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

/** Search box with category chips and an expandable panel for venue, date and price filters. */
export function SearchPanel({ onSearch }: Props) {
  const [filters, setFilters] = useState<SearchFilters>(EMPTY);
  const [expanded, setExpanded] = useState(false);

  const set = (key: keyof SearchFilters) => (e: { target: { value: string } }) =>
    setFilters((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(filters);
  };

  const pickCategory = (category: SearchFilters['category']) => {
    const next = { ...filters, category };
    setFilters(next);
    onSearch(next);
  };

  const reset = () => {
    setFilters(EMPTY);
    onSearch(EMPTY);
  };

  const activeCount = Object.entries(filters).filter(([k, v]) => v && k !== 'name' && k !== 'category').length;

  return (
    <form onSubmit={submit} role="search" className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <svg className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-soft" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="9" cy="9" r="6" />
            <path d="M14 14l4 4" />
          </svg>
          <input
            aria-label="Search events by name"
            className="field !rounded-full !py-3 pl-11"
            placeholder="Search events…"
            value={filters.name}
            onChange={set('name')}
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-ghost flex-1 sm:flex-none"
            aria-expanded={expanded}
            onClick={() => setExpanded((x) => !x)}
          >
            Filters{activeCount > 0 && <span className="rounded-full bg-accent px-1.5 text-xs text-white">{activeCount}</span>}
          </button>
          <button type="submit" className="btn-primary flex-1 sm:flex-none">
            Search
          </button>
        </div>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {(['', ...CATEGORIES] as const).map((c) => (
          <button
            key={c || 'all'}
            type="button"
            aria-pressed={filters.category === c}
            onClick={() => pickCategory(c)}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium capitalize transition ${
              filters.category === c ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink'
            }`}
          >
            {c || 'All'}
          </button>
        ))}
      </div>

      {expanded && (
        <div className="animate-rise grid gap-4 rounded-3xl bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
          <label>
            <span className="label">Venue</span>
            <input className="field" value={filters.venue} onChange={set('venue')} placeholder="Any venue" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className="label">From</span>
              <input className="field" type="date" value={filters.from} onChange={set('from')} />
            </label>
            <label>
              <span className="label">To</span>
              <input className="field" type="date" value={filters.to} onChange={set('to')} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className="label">Min price</span>
              <input className="field" type="number" min="0" value={filters.minPrice} onChange={set('minPrice')} placeholder="0" />
            </label>
            <label>
              <span className="label">Max price</span>
              <input className="field" type="number" min="0" value={filters.maxPrice} onChange={set('maxPrice')} placeholder="Any" />
            </label>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn-primary flex-1">
              Apply
            </button>
            <button type="button" className="btn-ghost" onClick={reset}>
              Reset
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
