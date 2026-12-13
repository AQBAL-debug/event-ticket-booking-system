import fs from 'node:fs';
import path from 'node:path';
import { createApp } from './app';
import { createDatabase } from './db/database';
import { UserRepository } from './repositories/userRepository';
import { AuthService } from './services/authService';

const PORT = Number(process.env.PORT ?? 4000);
const DB_FILE = process.env.DATABASE_FILE ?? path.join(__dirname, '..', 'data', 'tickets.db');
const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-only-secret-change-me';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@tickets.local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'admin123';

async function main(): Promise<void> {
  if (!process.env.JWT_SECRET) {
    console.warn('JWT_SECRET is not set; using an insecure development secret.');
  }

  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const db = createDatabase(DB_FILE);
  await new AuthService(new UserRepository(db), JWT_SECRET).ensureAdmin('Admin', ADMIN_EMAIL, ADMIN_PASSWORD);

  const app = createApp({ db, jwtSecret: JWT_SECRET, corsOrigin: process.env.CORS_ORIGIN?.split(',') });
  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
