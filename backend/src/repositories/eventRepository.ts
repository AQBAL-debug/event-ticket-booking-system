import type { Db } from '../db/database';
import type { Event, EventCategory, EventSearchCriteria, NewEvent } from '../types';

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  description: string;
  date: string;
  price: number;
  seats_available: number;
}

const toEvent = (row: EventRow): Event => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  description: row.description,
  date: row.date,
  price: row.price,
  seatsAvailable: row.seats_available,
});

/** Maps camelCase fields to their column names, for building UPDATE statements safely. */
const COLUMNS: Record<keyof NewEvent, string> = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  description: 'description',
  date: 'date',
  price: 'price',
  seatsAvailable: 'seats_available',
};

/**
 * Persistence for events. Dates are stored as ISO-8601 UTC strings, which
 * sort and compare correctly as plain text.
 */
export class EventRepository {
  constructor(private readonly db: Db) {}

  findById(id: number): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row && toEvent(row);
  }

  findByCode(code: string): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as EventRow | undefined;
    return row && toEvent(row);
  }

  /** Events starting after `afterIso` that match every given criterion, soonest first. */
  search(afterIso: string, criteria: EventSearchCriteria = {}): Event[] {
    const clauses = ['date > @afterIso'];
    const params: Record<string, unknown> = { afterIso };

    if (criteria.name) {
      clauses.push("name LIKE @name ESCAPE '\\'");
      params.name = `%${escapeLike(criteria.name)}%`;
    }
    if (criteria.venue) {
      clauses.push("venue LIKE @venue ESCAPE '\\'");
      params.venue = `%${escapeLike(criteria.venue)}%`;
    }
    if (criteria.category) {
      clauses.push('category = @category');
      params.category = criteria.category;
    }
    if (criteria.from) {
      clauses.push('date >= @from');
      params.from = criteria.from;
    }
    if (criteria.to) {
      clauses.push('date <= @to');
      params.to = criteria.to;
    }
    if (criteria.minPrice !== undefined) {
      clauses.push('price >= @minPrice');
      params.minPrice = criteria.minPrice;
    }
    if (criteria.maxPrice !== undefined) {
      clauses.push('price <= @maxPrice');
      params.maxPrice = criteria.maxPrice;
    }

    const sql = `SELECT * FROM events WHERE ${clauses.join(' AND ')} ORDER BY date ASC, id ASC`;
    return (this.db.prepare(sql).all(params) as EventRow[]).map(toEvent);
  }

  create(input: NewEvent): Event {
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, description, date, price, seats_available)
         VALUES (@code, @name, @venue, @category, @description, @date, @price, @seatsAvailable)`,
      )
      .run(input);
    return { id: Number(result.lastInsertRowid), ...input };
  }

  update(id: number, changes: Partial<NewEvent>): void {
    const keys = Object.keys(changes) as Array<keyof NewEvent>;
    if (keys.length === 0) return;
    const assignments = keys.map((key) => `${COLUMNS[key]} = @${key}`).join(', ');
    this.db.prepare(`UPDATE events SET ${assignments} WHERE id = @id`).run({ ...changes, id });
  }

  delete(id: number): boolean {
    return this.db.prepare('DELETE FROM events WHERE id = ?').run(id).changes > 0;
  }

  /**
   * Atomically takes seats if enough remain. Returns false (and changes nothing)
   * when there are not enough seats, which also protects against two bookings
   * racing for the last seats.
   */
  takeSeats(id: number, count: number): boolean {
    return (
      this.db
        .prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ? AND seats_available >= ?')
        .run(count, id, count).changes > 0
    );
  }

  addSeats(id: number, count: number): void {
    this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(count, id);
  }
}

/** Escapes LIKE wildcards so user input such as "50%" is matched literally. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}
