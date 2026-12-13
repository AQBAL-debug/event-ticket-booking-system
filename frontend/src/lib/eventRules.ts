import type { Booking, EventItem } from '../types';

/** Most tickets the picker offers in one booking (the API itself only caps at seats available). */
export const MAX_TICKETS_PER_BOOKING = 10;

export interface Availability {
  canBook: boolean;
  reason: 'Sold out' | 'Already started' | null;
}

const hasStarted = (isoDate: string, now: Date) => new Date(isoDate).getTime() <= now.getTime();

/** Mirrors the API's rules so the Book button can be disabled with a reason. */
export function bookingAvailability(event: EventItem, now: Date = new Date()): Availability {
  if (hasStarted(event.date, now)) return { canBook: false, reason: 'Already started' };
  if (event.seatsAvailable <= 0) return { canBook: false, reason: 'Sold out' };
  return { canBook: true, reason: null };
}

/** A booking can be cancelled while it is confirmed and its event has not started. */
export function canCancel(booking: Booking, now: Date = new Date()): boolean {
  return booking.status === 'confirmed' && !hasStarted(booking.event.date, now);
}

/** The choices for the ticket-count picker: 1 up to the seats left (capped). */
export function ticketOptions(seatsAvailable: number): number[] {
  const max = Math.min(Math.max(seatsAvailable, 0), MAX_TICKETS_PER_BOOKING);
  return Array.from({ length: max }, (_, i) => i + 1);
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function formatPrice(amount: number): string {
  return amount === 0 ? 'Free' : currency.format(amount);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
