import { formatDate, formatPrice, formatTime } from '../lib/eventRules';
import type { Booking } from '../types';
import { CategoryBadge } from './ui';

/** One booking shown as a horizontal ticket with a tear-off stub. */
export function BookingStub({ booking, onCancel }: { booking: Booking; onCancel?: () => void }) {
  const cancelled = booking.status === 'cancelled';

  return (
    <article
      style={{ ['--perf' as string]: '50%' }}
      className={`flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_12px_32px_-18px_rgba(27,26,23,0.4)] sm:flex-row ${
        cancelled ? 'opacity-60' : ''
      }`}
    >
      <div className="flex-1 p-5 sm:p-6">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <CategoryBadge category={booking.event.category} />
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
              cancelled ? 'bg-ink/10 text-ink-soft' : 'bg-sports/15 text-sports'
            }`}
          >
            {booking.status}
          </span>
        </div>
        <h3 className={`text-xl font-bold ${cancelled ? 'line-through decoration-2' : ''}`}>{booking.event.name}</h3>
        <p className="mt-1 text-sm text-ink-soft">
          {formatDate(booking.event.date)} · {formatTime(booking.event.date)} · {booking.event.venue}
        </p>
        <p className="mt-3 font-mono text-xs text-ink-soft">
          #{String(booking.id).padStart(6, '0')} · booked {formatDate(booking.bookedAt)}
        </p>
      </div>

      <div className="relative flex items-center justify-between gap-4 border-t-2 border-dashed border-ink/10 p-5 sm:w-56 sm:flex-col sm:items-stretch sm:justify-center sm:border-t-0 sm:border-l-2 sm:p-6">
        <div className="sm:text-center">
          <p className="font-display text-3xl font-extrabold">×{booking.tickets}</p>
          <p className="text-sm text-ink-soft">{formatPrice(booking.totalPrice)} total</p>
        </div>
        {onCancel && (
          <button className="btn-danger" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
