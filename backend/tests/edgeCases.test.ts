import request from 'supertest';
import express from 'express';
import { createDatabase } from '../src/db/database';
import { errorHandler } from '../src/middleware/errorHandler';
import { UserRepository } from '../src/repositories/userRepository';
import { AuthService } from '../src/services/authService';
import { roundToCents } from '../src/money';
import { auth, login, setupTestApp, TestContext } from './helpers';

describe('API edge cases', () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await setupTestApp();
  });

  it('reports health without authentication', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(ctx.app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it('returns 400 for a malformed JSON body', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/valid JSON/i);
  });

  it('returns 400 for a non-numeric id', async () => {
    const res = await request(ctx.app).get('/api/events/abc').set(auth(ctx.userToken));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/positive whole number/i);
  });

  it('rejects an invalid search date', async () => {
    const res = await request(ctx.app)
      .get('/api/events/search')
      .query({ from: 'someday' })
      .set(auth(ctx.userToken));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/from must be a valid date/i);
  });

  it('rejects a token that does not use the Bearer scheme', async () => {
    const res = await request(ctx.app).get('/api/events').set('Authorization', `Token ${ctx.userToken}`);
    expect(res.status).toBe(401);
  });
});

describe('AuthService.ensureAdmin', () => {
  it('promotes an existing user to admin instead of creating a duplicate', async () => {
    const db = createDatabase(':memory:');
    const service = new AuthService(new UserRepository(db), 'secret');
    await service.register({ name: 'Dana', email: 'dana@test.com', password: 'secret123' });

    await service.ensureAdmin('Dana', 'dana@test.com', 'ignored');

    const result = await service.login('dana@test.com', 'secret123');
    expect(result.user.role).toBe('admin');
  });

  it('does nothing when the admin already exists', async () => {
    const ctx = await setupTestApp();
    const db = createDatabase(':memory:');
    const service = new AuthService(new UserRepository(db), 'secret');
    await service.ensureAdmin('Admin', 'root@test.com', 'admin123');
    await service.ensureAdmin('Admin', 'root@test.com', 'admin123');

    expect((await service.login('root@test.com', 'admin123')).user.role).toBe('admin');
    expect(await login(ctx.app, 'admin@test.com', 'admin123')).toEqual(expect.any(String));
  });
});

describe('errorHandler', () => {
  it('hides unexpected errors behind a generic 500', async () => {
    const app = express();
    app.get('/boom', () => {
      throw new Error('database exploded');
    });
    app.use(errorHandler);
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Something went wrong' });
    spy.mockRestore();
  });
});

describe('roundToCents', () => {
  it.each([
    [149.97, 149.97],
    [1.005, 1.01],
    [0.1 + 0.2, 0.3],
    [10, 10],
  ])('rounds %p to %p', (input, expected) => {
    expect(roundToCents(input)).toBe(expected);
  });
});
