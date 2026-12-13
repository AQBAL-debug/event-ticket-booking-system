import { useState } from 'react';
import { api, ApiError } from '../api/client';
import { formatDate, formatPrice, formatTime, ticketOptions } from '../lib/eventRules';
import type { EventItem } from '../types';
import { ErrorText, Modal } from './ui';

interface Props {
  event: EventItem | null;
  onClose: () => void;
  onBooked: (event: EventItem, tickets: number) => void;
}

/** Lets the user choose a ticket count, shows the total and confirms the booking. */
export function BookDialog({ event, onClose, onBooked }: Props) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!event) return null;
  const options = ticketOptions(event.seatsAvailable);

  const close = () => {
    setTickets(1);
    setError('');
    onClose();
  };

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await api.bookEvent(event.id, tickets);
      onBooked(event, tickets);
      setTickets(1);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not complete the booking');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={close} title="Book tickets">
      <div className="space-y-5">
        <div className="rounded-2xl bg-white p-4">
          <p className="font-bold">{event.name}</p>
          <p className="text-sm text-ink-soft">
            {formatDate(event.date)} · {formatTime(event.date)} · {event.venue}
          </p>
        </div>

        <div>
          <span className="label" id="tickets-label">
            Number of tickets
          </span>
          <div role="radiogroup" aria-labelledby="tickets-label" className="flex flex-wrap gap-2">
            {options.map((n) => (
              <button
                key={n}
                role="radio"
                aria-checked={tickets === n}
                onClick={() => setTickets(n)}
                className={`h-11 w-11 rounded-xl border text-sm font-semibold transition ${
                  tickets === n ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-white hover:border-ink'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-soft">{event.seatsAvailable} seats left</p>
        </div>

        <div className="flex items-end justify-between border-t-2 border-dashed border-ink/10 pt-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">Total</p>
            <p className="font-display text-3xl font-extrabold" data-testid="booking-total">
              {formatPrice(Math.round(event.price * tickets * 100) / 100)}
            </p>
          </div>
          <p className="text-sm text-ink-soft">
            {tickets} × {formatPrice(event.price)}
          </p>
        </div>

        <ErrorText>{error}</ErrorText>

        <div className="flex justify-end gap-2">
          <button className="btn-ghost" onClick={close}>
            Cancel
          </button>
          <button className="btn-accent" onClick={confirm} disabled={busy}>
            {busy ? 'Booking…' : `Confirm ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
