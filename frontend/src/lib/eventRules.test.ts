import { bookingAvailability, canCancel, formatPrice, ticketOptions } from './eventRules';
import type { Booking, EventItem } from '../types';

const NOW = new Date('2030-01-01T10:00:00.000Z');

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: 'ROCK',
  name: 'Rock Night',
  venue: 'Arena',
  category: 'concert',
  description: '',
  date: '2030-06-01T19:00:00.000Z',
  price: 25,
  seatsAvailable: 10,
  ...overrides,
});

const booking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 1,
  userId: 1,
  eventId: 1,
  tickets: 2,
  totalPrice: 50,
  bookedAt: '2030-01-01T09:00:00.000Z',
  status: 'confirmed',
  event: { id: 1, code: 'ROCK', name: 'Rock Night', venue: 'Arena', category: 'concert', date: '2030-06-01T19:00:00.000Z', price: 25 },
  ...overrides,
});

describe('bookingAvailability', () => {
  it('allows booking an upcoming event with seats', () => {
    expect(bookingAvailability(event(), NOW)).toEqual({ canBook: true, reason: null });
  });

  it('blocks a sold-out event', () => {
    expect(bookingAvailability(event({ seatsAvailable: 0 }), NOW)).toEqual({ canBook: false, reason: 'Sold out' });
  });

  it('blocks an event that has started (from its exact start time)', () => {
    const started = event({ date: NOW.toISOString() });
    expect(bookingAvailability(started, NOW)).toEqual({ canBook: false, reason: 'Already started' });
  });

  it('reports "started" before "sold out" when both apply', () => {
    const both = event({ date: '2029-12-31T00:00:00.000Z', seatsAvailable: 0 });
    expect(bookingAvailability(both, NOW).reason).toBe('Already started');
  });
});

describe('canCancel', () => {
  it('allows cancelling a confirmed booking for an upcoming event', () => {
    expect(canCancel(booking(), NOW)).toBe(true);
  });

  it('does not allow cancelling an already cancelled booking', () => {
    expect(canCancel(booking({ status: 'cancelled' }), NOW)).toBe(false);
  });

  it('does not allow cancelling once the event has started', () => {
    const started = booking();
    started.event = { ...started.event, date: '2029-12-31T00:00:00.000Z' };
    expect(canCancel(started, NOW)).toBe(false);
  });
});

describe('ticketOptions', () => {
  it('offers 1..seats when fewer than the cap remain', () => {
    expect(ticketOptions(3)).toEqual([1, 2, 3]);
  });

  it('caps the picker at 10 tickets', () => {
    expect(ticketOptions(500)).toHaveLength(10);
  });

  it('offers nothing when sold out', () => {
    expect(ticketOptions(0)).toEqual([]);
  });
});

describe('formatPrice', () => {
  it('formats as currency with two decimals', () => {
    expect(formatPrice(49.9)).toBe('$49.90');
  });

  it('shows free events as "Free"', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});
