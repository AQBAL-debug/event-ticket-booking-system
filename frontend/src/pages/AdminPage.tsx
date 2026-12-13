import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import { EventForm } from '../components/EventForm';
import { CategoryBadge, EmptyState, ErrorText, Modal, Spinner } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPrice, formatTime } from '../lib/eventRules';
import type { EventInput, EventItem } from '../types';

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null;

/** Admin dashboard: create, edit and delete events, and add seats. */
export function AdminPage() {
  const notify = useToast();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);

  const load = useCallback(async () => {
    try {
      setEvents(await api.listEvents());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load events');
      setEvents([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const done = async (message: string) => {
    setDialog(null);
    notify(message);
    await load();
  };

  const totalSeats = (events ?? []).reduce((sum, e) => sum + e.seatsAvailable, 0);
  const soldOut = (events ?? []).filter((e) => e.seatsAvailable === 0).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-sm text-accent">BACKSTAGE</p>
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">Manage events</h1>
        </div>
        <button className="btn-accent" onClick={() => setDialog({ kind: 'create' })}>
          + New event
        </button>
      </header>

      <div className="mb-8 grid grid-cols-3 gap-3 sm:gap-4">
        <Stat label="Upcoming events" value={events?.length ?? '–'} />
        <Stat label="Seats on sale" value={events ? totalSeats.toLocaleString() : '–'} />
        <Stat label="Sold out" value={events ? soldOut : '–'} />
      </div>

      <ErrorText>{error}</ErrorText>

      {events === null ? (
        <Spinner />
      ) : events.length === 0 ? (
        <EmptyState title="No upcoming events">Create your first event to get started.</EmptyState>
      ) : (
        <ul className="divide-y divide-ink/10 overflow-hidden rounded-3xl bg-white">
          {events.map((event) => (
            <li key={event.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <CategoryBadge category={event.category} />
                  <span className="font-mono text-xs text-ink-soft">{event.code}</span>
                </div>
                <p className="font-bold">{event.name}</p>
                <p className="text-sm text-ink-soft">
                  {formatDate(event.date)} · {formatTime(event.date)} · {event.venue}
                </p>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <span>
                  <span className="block text-xs text-ink-soft">Price</span>
                  <strong>{formatPrice(event.price)}</strong>
                </span>
                <span>
                  <span className="block text-xs text-ink-soft">Seats</span>
                  <strong className={event.seatsAvailable === 0 ? 'text-accent-dark' : ''}>{event.seatsAvailable}</strong>
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="btn-ghost !px-4 !py-2" onClick={() => setDialog({ kind: 'seats', event })}>
                  Add seats
                </button>
                <button className="btn-ghost !px-4 !py-2" onClick={() => setDialog({ kind: 'edit', event })}>
                  Edit
                </button>
                <button className="btn-danger !px-4 !py-2" onClick={() => setDialog({ kind: 'delete', event })}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={dialog?.kind === 'create'} onClose={() => setDialog(null)} title="New event">
        <EventForm
          submitLabel="Create event"
          onCancel={() => setDialog(null)}
          onSubmit={async (input: EventInput) => {
            await api.createEvent(input);
            await done(`Created ${input.name}`);
          }}
        />
      </Modal>

      {dialog?.kind === 'edit' && (
        <Modal open onClose={() => setDialog(null)} title="Edit event">
          <EventForm
            initial={dialog.event}
            submitLabel="Save changes"
            onCancel={() => setDialog(null)}
            onSubmit={async (input) => {
              await api.updateEvent(dialog.event.id, input);
              await done(`Updated ${input.name}`);
            }}
          />
        </Modal>
      )}

      {dialog?.kind === 'seats' && (
        <AddSeatsDialog event={dialog.event} onClose={() => setDialog(null)} onDone={done} />
      )}

      {dialog?.kind === 'delete' && (
        <DeleteDialog event={dialog.event} onClose={() => setDialog(null)} onDone={done} />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-white p-4 sm:p-5">
      <p className="font-display text-2xl font-extrabold sm:text-3xl">{value}</p>
      <p className="text-xs text-ink-soft sm:text-sm">{label}</p>
    </div>
  );
}

interface ActionProps {
  event: EventItem;
  onClose: () => void;
  onDone: (message: string) => Promise<void>;
}

function AddSeatsDialog({ event, onClose, onDone }: ActionProps) {
  const [seats, setSeats] = useState('50');
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.addSeats(event.id, Number(seats));
      await onDone(`Added ${seats} seats to ${event.name}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add seats');
    }
  };

  return (
    <Modal open onClose={onClose} title="Add seats">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-ink-soft">
          <strong className="text-ink">{event.name}</strong> currently has {event.seatsAvailable} seats available.
        </p>
        <label className="block">
          <span className="label">Seats to add</span>
          <input className="field" type="number" min="1" step="1" required value={seats} onChange={(e) => setSeats(e.target.value)} />
        </label>
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            Add seats
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteDialog({ event, onClose, onDone }: ActionProps) {
  const [error, setError] = useState('');

  const confirm = async () => {
    try {
      await api.deleteEvent(event.id);
      await onDone(`Deleted ${event.name}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete the event');
    }
  };

  return (
    <Modal open onClose={onClose} title="Delete event?">
      <div className="space-y-5">
        <p className="text-ink-soft">
          <strong className="text-ink">{event.name}</strong> and all of its bookings will be removed. This cannot be undone.
        </p>
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose}>
            Keep it
          </button>
          <button className="btn-danger" onClick={confirm}>
            Delete event
          </button>
        </div>
      </div>
    </Modal>
  );
}
