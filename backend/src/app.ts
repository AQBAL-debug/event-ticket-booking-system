import cors from 'cors';
import express, { Router, type Express } from 'express';
import type { Db } from './db/database';
import { authenticate } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { authRoutes } from './routes/authRoutes';
import { eventRoutes } from './routes/eventRoutes';
import { AuthService } from './services/authService';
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
  const authService = new AuthService(new UserRepository(db), jwtSecret, now);
  const eventService = new EventService(new EventRepository(db), now);

  const app = express();
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
  app.use(express.json());

  const requireAuth = authenticate(authService);
  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', requireAuth, eventRoutes(eventService));
  // Booking routes are protected; their handlers come next.
  app.use('/api/bookings', requireAuth, Router());

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
