import cors from 'cors';
import express, { type Express } from 'express';
import type { Db } from './db/database';
import { authenticate } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { BookingRepository } from './repositories/bookingRepository';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { authRoutes } from './routes/authRoutes';
import { bookingRoutes } from './routes/bookingRoutes';
import { eventRoutes } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { EventService } from './services/eventService';
import type { Clock } from './types';

export interface AppOptions {
  db: Db;
  jwtSecret: string;
  /** Source of "now"; defaults to the real clock. Tests pass a controllable one. */
  now?: Clock;
  corsOrigin?: string | string[];
}

/** Wires repositories, services and routes together (composition root). */
export function createApp({ db, jwtSecret, now = () => new Date(), corsOrigin }: AppOptions): Express {
  const userRepository = new UserRepository(db);
  const eventRepository = new EventRepository(db);
  const bookingRepository = new BookingRepository(db);

  const authService = new AuthService(userRepository, jwtSecret, now);
  const eventService = new EventService(eventRepository, now);
  const bookingService = new BookingService(
    eventRepository,
    bookingRepository,
    (work) => db.transaction(work)(),
    now,
  );

  const app = express();
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const requireAuth = authenticate(authService);
  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', requireAuth, eventRoutes(eventService, bookingService));
  app.use('/api/bookings', requireAuth, bookingRoutes(bookingService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
