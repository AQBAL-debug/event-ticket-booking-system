/**
 * Fills the database with sample upcoming events so the app has something
 * to show on first run. Safe to re-run: events whose code already exists are skipped.
 *
 *   npm run seed
 */
import fs from 'node:fs';
import path from 'node:path';
import { createDatabase } from './db/database';
import { EventRepository } from './repositories/eventRepository';
import type { NewEvent } from './types';

const DB_FILE = process.env.DATABASE_FILE ?? path.join(__dirname, '..', 'data', 'tickets.db');

/** A date `days` from now at the given UTC hour, so seeded events are always upcoming. */
function inDays(days: number, hour: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
}

const SAMPLE_EVENTS: NewEvent[] = [
  { code: 'NEON-NIGHTS', name: 'Neon Nights: Synthwave Live', venue: 'The Electric Ballroom', category: 'concert', description: 'A night of retro synths, lasers and analogue drum machines.', date: inDays(6, 19), price: 45, seatsAvailable: 180 },
  { code: 'DEVSUMMIT-26', name: 'DevSummit 2026', venue: 'Harbour Convention Centre', category: 'conference', description: 'Two tracks on testing, architecture and AI-assisted development.', date: inDays(14, 9), price: 249, seatsAvailable: 400 },
  { code: 'CITY-DERBY', name: 'City Derby: Reds vs Blues', venue: 'Riverside Stadium', category: 'sports', description: 'The local rivalry returns for the season decider.', date: inDays(9, 15), price: 65, seatsAvailable: 8 },
  { code: 'HAMLET-RSC', name: 'Hamlet', venue: 'Old Vic Playhouse', category: 'theatre', description: 'A bold modern staging of the classic tragedy.', date: inDays(21, 18), price: 55, seatsAvailable: 120 },
  { code: 'LAUGH-LATE', name: 'Late Laughs Stand-up', venue: 'The Basement Club', category: 'comedy', description: 'Five comics, one mic, no mercy.', date: inDays(3, 21), price: 20, seatsAvailable: 60 },
  { code: 'SUNFEST', name: 'Sunfest Open Air', venue: 'Meadow Park', category: 'festival', description: 'Three stages, food trucks and sunset sets.', date: inDays(35, 12), price: 89, seatsAvailable: 2000 },
  { code: 'JAZZ-CELLAR', name: 'Jazz in the Cellar', venue: 'Blue Note Cellar', category: 'concert', description: 'An intimate evening with the Marlow Trio.', date: inDays(11, 20), price: 30, seatsAvailable: 0 },
  { code: 'DESIGN-WEEK', name: 'Design Week Talks', venue: 'Harbour Convention Centre', category: 'conference', description: 'Product designers on craft, tools and teams.', date: inDays(28, 10), price: 0, seatsAvailable: 250 },
];

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const events = new EventRepository(createDatabase(DB_FILE));
let added = 0;
for (const event of SAMPLE_EVENTS) {
  if (!events.findByCode(event.code)) {
    events.create(event);
    added++;
  }
}
console.log(`Seeded ${added} event(s) into ${DB_FILE}`);
