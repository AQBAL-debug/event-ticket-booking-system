import type { Db } from '../db/database';
import type { Booking, BookingStatus, BookingWithEvent, EventCategory } from '../types';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  e_code: string;
  e_name: string;
  e_venue: string;
  e_category: EventCategory;
  e_date: string;
  e_price: number;
}

const toBooking = (row: BookingRow): Booking => ({
  id: row.id,
  userId: row.user_id,
  eventId: row.event_id,
  tickets: row.tickets,
  totalPrice: row.total_price,
  bookedAt: row.booked_at,
  status: row.status,
});

/** Persistence for bookings. */
export class BookingRepository {
  constructor(private readonly db: Db) {}

  findById(id: number): Booking | undefined {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingRow | undefined;
    return row && toBooking(row);
  }

  create(input: Omit<Booking, 'id'>): Booking {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
         VALUES (@userId, @eventId, @tickets, @totalPrice, @bookedAt, @status)`,
      )
      .run(input);
    return { id: Number(result.lastInsertRowid), ...input };
  }

  setStatus(id: number, status: BookingStatus): void {
    this.db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, id);
  }

  /** A user's bookings with the event they belong to, newest first. */
  findByUser(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT b.*, e.code AS e_code, e.name AS e_name, e.venue AS e_venue,
                e.category AS e_category, e.date AS e_date, e.price AS e_price
         FROM bookings b JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`,
      )
      .all(userId) as BookingWithEventRow[];

    return rows.map((row) => ({
      ...toBooking(row),
      event: {
        id: row.event_id,
        code: row.e_code,
        name: row.e_name,
        venue: row.e_venue,
        category: row.e_category,
        date: row.e_date,
        price: row.e_price,
      },
    }));
  }
}
