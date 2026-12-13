import { ForbiddenError, NotFoundError, ValidationError } from '../errors';
import { roundToCents } from '../money';
import type { BookingRepository } from '../repositories/bookingRepository';
import type { EventRepository } from '../repositories/eventRepository';
import type { Booking, BookingWithEvent, Clock, Event } from '../types';

/** Runs a function inside one database transaction. */
export type TransactionRunner = <T>(work: () => T) => T;

/** Business rules for booking and cancelling tickets. */
export class BookingService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly inTransaction: TransactionRunner,
    private readonly now: Clock,
  ) {}

  /**
   * Books tickets for an upcoming event. The seat check, seat update and
   * booking insert happen in one transaction, so seats never go negative and
   * a failed booking leaves seats unchanged.
   */
  book(userId: number, eventId: number, tickets: number): Booking {
    return this.inTransaction(() => {
      const event = this.findEvent(eventId);
      const now = this.now();

      if (this.hasStarted(event, now)) {
        throw new ValidationError('This event has already started and can no longer be booked');
      }
      if (event.seatsAvailable === 0) {
        throw new ValidationError('This event is sold out');
      }
      if (!this.events.takeSeats(eventId, tickets)) {
        const seats = event.seatsAvailable;
        throw new ValidationError(`Only ${seats} ${seats === 1 ? 'seat' : 'seats'} available`);
      }

      return this.bookings.create({
        userId,
        eventId,
        tickets,
        totalPrice: roundToCents(event.price * tickets),
        bookedAt: now.toISOString(),
        status: 'confirmed',
      });
    });
  }

  listForUser(userId: number): BookingWithEvent[] {
    return this.bookings.findByUser(userId);
  }

  /** Cancels a confirmed booking before its event starts and frees its seats. */
  cancel(userId: number, bookingId: number): Booking {
    return this.inTransaction(() => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw new NotFoundError(`Booking ${bookingId} not found`);
      if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
      if (booking.status === 'cancelled') throw new ValidationError('This booking is already cancelled');

      const event = this.findEvent(booking.eventId);
      if (this.hasStarted(event, this.now())) {
        throw new ValidationError('This event has already started, so the booking can no longer be cancelled');
      }

      this.bookings.setStatus(booking.id, 'cancelled');
      this.events.addSeats(event.id, booking.tickets);
      return { ...booking, status: 'cancelled' };
    });
  }

  private findEvent(eventId: number): Event {
    const event = this.events.findById(eventId);
    if (!event) throw new NotFoundError(`Event ${eventId} not found`);
    return event;
  }

  /** An event counts as started from its exact start time onwards. */
  private hasStarted(event: Event, now: Date): boolean {
    return new Date(event.date).getTime() <= now.getTime();
  }
}
