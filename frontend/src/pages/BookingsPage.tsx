import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { BookingStub } from '../components/BookingStub';
import { EmptyState, ErrorText, Modal, Spinner } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { canCancel, formatDate } from '../lib/eventRules';
import type { Booking } from '../types';

type Tab = 'upcoming' | 'past';

/** The logged-in user's bookings, with cancellation for those that still allow it. */
export function BookingsPage() {
  const notify = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('upcoming');
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your bookings');
      setBookings([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmCancel = async () => {
    if (!toCancel) return;
    setBusy(true);
    try {
      await api.cancelBooking(toCancel.id);
      notify('Booking cancelled. Your seats have been released.');
      setToCancel(null);
      await load();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Could not cancel the booking', 'error');
    } finally {
      setBusy(false);
    }
  };

  const now = new Date();
  const isUpcoming = (b: Booking) => b.status === 'confirmed' && new Date(b.event.date) > now;
  const visible = (bookings ?? []).filter((b) => (tab === 'upcoming' ? isUpcoming(b) : !isUpcoming(b)));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-sm text-accent">YOUR WALLET</p>
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">My Bookings</h1>
        </div>
        <div role="tablist" className="flex rounded-full bg-paper-dark p-1">
          {(['upcoming', 'past'] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold capitalize transition ${
                tab === t ? 'bg-ink text-paper' : 'text-ink-soft'
              }`}
            >
              {t === 'past' ? 'Past & cancelled' : t}
            </button>
          ))}
        </div>
      </header>

      <ErrorText>{error}</ErrorText>

      {bookings === null ? (
        <Spinner label="Loading bookings" />
      ) : visible.length === 0 ? (
        <EmptyState title={tab === 'upcoming' ? 'No upcoming tickets' : 'Nothing here yet'}>
          {tab === 'upcoming' && (
            <Link to="/" className="btn-accent mt-4">
              Browse events
            </Link>
          )}
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {visible.map((b, i) => (
            <li key={b.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
              <BookingStub booking={b} onCancel={canCancel(b, now) ? () => setToCancel(b) : undefined} />
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!toCancel} onClose={() => setToCancel(null)} title="Cancel this booking?">
        {toCancel && (
          <div className="space-y-5">
            <p className="text-ink-soft">
              {toCancel.tickets} {toCancel.tickets === 1 ? 'ticket' : 'tickets'} for{' '}
              <strong className="text-ink">{toCancel.event.name}</strong> on {formatDate(toCancel.event.date)}. The seats
              go back on sale straight away.
            </p>
            <div className="flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setToCancel(null)}>
                Keep booking
              </button>
              <button className="btn-danger" onClick={confirmCancel} disabled={busy}>
                {busy ? 'Cancelling…' : 'Yes, cancel'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
