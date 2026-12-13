import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app';
import { createDatabase } from '../src/db/database';
import { AuthService } from '../src/services/authService';
import { UserRepository } from '../src/repositories/userRepository';

/** A controllable clock so tests can move "now" past an event's start time. */
export class TestClock {
  constructor(public current: Date = new Date('2030-01-01T10:00:00.000Z')) {}
  now = (): Date => this.current;
  set(iso: string): void {
    this.current = new Date(iso);
  }
}

export interface TestContext {
  app: Express;
  clock: TestClock;
  adminToken: string;
  userToken: string;
  otherUserToken: string;
}

const JWT_SECRET = 'test-secret';

/**
 * Builds a fresh app backed by an isolated SQLite database, with one admin
 * and two regular users already logged in.
 */
export async function setupTestApp(): Promise<TestContext> {
  const db = createDatabase(':memory:');
  const clock = new TestClock();
  const app = createApp({ db, jwtSecret: JWT_SECRET, now: clock.now });

  const authService = new AuthService(new UserRepository(db), JWT_SECRET);
  await authService.ensureAdmin('Admin', 'admin@test.com', 'admin123');

  const adminToken = await login(app, 'admin@test.com', 'admin123');
  const userToken = await registerAndLogin(app, 'Alice', 'alice@test.com');
  const otherUserToken = await registerAndLogin(app, 'Bob', 'bob@test.com');

  return { app, clock, adminToken, userToken, otherUserToken };
}

export async function login(app: Express, email: string, password: string): Promise<string> {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.token;
}

export async function registerAndLogin(app: Express, name: string, email: string): Promise<string> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: 'secret123' });
  return res.body.token;
}

/** A valid event payload; override any field per test. */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    code: 'ROCK-2030',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    date: '2030-06-15T19:00:00.000Z',
    price: 49.99,
    seatsAvailable: 100,
    ...overrides,
  };
}

export async function createEvent(
  app: Express,
  adminToken: string,
  overrides: Record<string, unknown> = {},
) {
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(eventPayload(overrides));
  if (res.status !== 201) {
    throw new Error(`createEvent failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body;
}

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
