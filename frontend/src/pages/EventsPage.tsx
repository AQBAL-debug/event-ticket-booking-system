import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import { BookDialog } from '../components/BookDialog';
import { EventCard } from '../components/EventCard';
import { SearchPanel } from '../components/SearchPanel';
import { EmptyState, ErrorText, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { EventItem, SearchFilters } from '../types';

const hasFilters = (f: SearchFilters) => Object.values(f).some(Boolean);

/** Home: upcoming events with search/filter and the booking flow. */
export function EventsPage() {
  const { user } = useAuth();
  const notify = useToast();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [filters, setFilters] = useState<SearchFilters>({});
  const [error, setError] = useState('');
  const [booking, setBooking] = useState<EventItem | null>(null);

  const load = useCallback(async (f: SearchFilters) => {
    setError('');
    try {
      setEvents(hasFilters(f) ? await api.searchEvents(f) : await api.listEvents());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load events');
      setEvents([]);
    }
  }, []);

  useEffect(() => {
    load(filters);
  }, [filters, load]);

  const onBooked = (event: EventItem, tickets: number) => {
    setBooking(null);
    notify(`Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${event.name}`);
    load(filters);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-8">
        <p className="font-mono text-sm text-accent">HI {user?.name.split(' ')[0].toUpperCase()} —</p>
        <h1 className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">What's on next</h1>
      </header>

      <SearchPanel onSearch={setFilters} />

      <div className="mt-8">
        <ErrorText>{error}</ErrorText>
        {events === null ? (
          <Spinner label="Loading events" />
        ) : events.length === 0 ? (
          <EmptyState title={hasFilters(filters) ? 'No events match those filters' : 'No upcoming events yet'}>
            {hasFilters(filters) ? 'Try widening your search.' : 'Check back soon.'}
          </EmptyState>
        ) : (
          <>
            <p className="mb-4 text-sm text-ink-soft">
              {events.length} {events.length === 1 ? 'event' : 'events'}
              {hasFilters(filters) && ' found'}
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event, i) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onBook={setBooking}
                  style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <BookDialog event={booking} onClose={() => setBooking(null)} onBooked={onBooked} />
    </div>
  );
}
