import { useState, type FormEvent } from 'react';
import { CATEGORIES, type EventInput, type EventItem } from '../types';
import { ErrorText } from './ui';

interface Props {
  initial?: EventItem;
  submitLabel: string;
  onSubmit: (input: EventInput) => Promise<void>;
  onCancel: () => void;
}

/** Converts an ISO date to the value a datetime-local input expects (local time). */
function toLocalInput(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Create / edit form for an event (admin only). */
export function EventForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState({
    code: initial?.code ?? '',
    name: initial?.name ?? '',
    venue: initial?.venue ?? '',
    category: initial?.category ?? 'concert',
    description: initial?.description ?? '',
    date: toLocalInput(initial?.date),
    price: initial ? String(initial.price) : '',
    seatsAvailable: initial ? String(initial.seatsAvailable) : '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSubmit({
        ...form,
        category: form.category as EventInput['category'],
        date: new Date(form.date).toISOString(),
        price: Number(form.price),
        seatsAvailable: Number(form.seatsAvailable),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the event');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Event code">
          <input className="field font-mono uppercase" required maxLength={40} value={form.code} onChange={set('code')} placeholder="ROCK-2030" />
        </Field>
        <Field label="Category">
          <select className="field capitalize" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Name">
        <input className="field" required value={form.name} onChange={set('name')} />
      </Field>
      <Field label="Venue">
        <input className="field" required value={form.venue} onChange={set('venue')} />
      </Field>
      <Field label="Date & time">
        <input className="field" type="datetime-local" required value={form.date} onChange={set('date')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ticket price ($)">
          <input className="field" type="number" min="0" step="0.01" required value={form.price} onChange={set('price')} />
        </Field>
        <Field label="Seats available">
          <input className="field" type="number" min="0" step="1" required value={form.seatsAvailable} onChange={set('seatsAvailable')} />
        </Field>
      </div>
      <Field label="Description (optional)">
        <textarea className="field min-h-20" value={form.description} onChange={set('description')} />
      </Field>

      <ErrorText>{error}</ErrorText>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}
