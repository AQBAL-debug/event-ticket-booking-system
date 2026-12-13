import Database from 'better-sqlite3';

export type Db = Database.Database;

/**
 * Opens (or creates) the SQLite database and applies the schema.
 * Pass ':memory:' for an isolated database in tests; production uses a file.
 */
export function createDatabase(filename: string): Db {
  const db = new Database(filename);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  migrate(db);
  return db;
}

function migrate(db: Db): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      created_at    TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      code            TEXT NOT NULL UNIQUE,
      name            TEXT NOT NULL,
      venue           TEXT NOT NULL,
      category        TEXT NOT NULL,
      description     TEXT NOT NULL DEFAULT '',
      date            TEXT NOT NULL,
      price           REAL NOT NULL CHECK (price >= 0),
      seats_available INTEGER NOT NULL CHECK (seats_available >= 0)
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_id    INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      tickets     INTEGER NOT NULL CHECK (tickets >= 1),
      total_price REAL NOT NULL,
      booked_at   TEXT NOT NULL,
      status      TEXT NOT NULL CHECK (status IN ('confirmed', 'cancelled'))
    );

    CREATE INDEX IF NOT EXISTS idx_events_date ON events(date);
    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
  `);
}
