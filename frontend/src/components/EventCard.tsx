import type { ReactNode } from 'react';
import { bookingAvailability, formatDate, formatPrice, formatTime } from '../lib/eventRules';
import type { EventItem } from '../types';
import { CategoryBadge, categoryColor } from './ui';

interface Props {
  event: EventItem;
  now?: Date;
  onBook?: (event: EventItem) => void;
  /** Extra controls (e.g. admin actions) shown in the stub. */
  actions?: ReactNode;
  style?: React.CSSProperties;
}

/** An event drawn as a ticket: details on top, a tear-off stub with price and action below. */
export function EventCard({ event, now = new Date(), onBook, actions, style }: Props) {
  const { canBook, reason } = bookingAvailability(event, now);
  const day = new Date(event.date);
  const lowStock = canBook && event.seatsAvailable <= 10;

  return (
    <article
      style={{ ['--perf' as string]: '68%', ...style }}
      className="ticket animate-rise group flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_1px_0_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(27,26,23,0.35)] transition hover:-translate-y-1"
    >
      <div className={`${categoryColor(event.category)} h-1.5`} />
      <div className="flex flex-1 gap-4 p-5">
        <div className="flex w-14 shrink-0 flex-col items-center rounded-2xl bg-paper py-2 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
            {day.toLocaleDateString(undefined, { month: 'short' })}
          </span>
          <span className="font-display text-2xl font-extrabold leading-none">{day.getDate()}</span>
          <span className="mt-0.5 text-[11px] text-ink-soft">{day.toLocaleDateString(undefined, { weekday: 'short' })}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center gap-2">
            <CategoryBadge category={event.category} />
            <span className="font-mono text-[11px] text-ink-soft">{event.code}</span>
          </div>
          <h3 className="text-lg leading-snug font-bold break-words">{event.name}</h3>
          <p className="mt-1 text-sm text-ink-soft">
            {event.venue} · {formatTime(event.date)}
          </p>
          {event.description && <p className="mt-2 line-clamp-2 text-sm text-ink-soft/90">{event.description}</p>}
        </div>
      </div>

      <div className="mx-5 border-t-2 border-dashed border-ink/10" />

      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <p className="font-display text-xl font-extrabold">{formatPrice(event.price)}</p>
          <p className={`text-xs font-medium ${lowStock ? 'text-accent-dark' : 'text-ink-soft'}`}>
            {event.seatsAvailable === 0 ? 'No seats left' : `${event.seatsAvailable} seats left`}
            <span className="sr-only"> for {formatDate(event.date)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {onBook && (
            <button
              className="btn-accent"
              disabled={!canBook}
              onClick={() => onBook(event)}
              aria-label={canBook ? `Book ${event.name}` : `${event.name}: ${reason}`}
            >
              {canBook ? 'Book' : reason}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
