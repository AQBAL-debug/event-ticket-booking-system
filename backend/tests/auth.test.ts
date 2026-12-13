import request from 'supertest';
import { setupTestApp, TestContext } from './helpers';

describe('Auth API', () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await setupTestApp();
  });

  describe('POST /api/auth/register', () => {
    it('creates a user and returns a token without exposing the password', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Carol', email: 'carol@test.com', password: 'secret123' });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ name: 'Carol', email: 'carol@test.com', role: 'user' });
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('always registers as a regular user, even if a role is sent', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Eve', email: 'eve@test.com', password: 'secret123', role: 'admin' });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('rejects a duplicate email (case-insensitive)', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Alice 2', email: 'ALICE@test.com', password: 'secret123' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already registered/i);
    });

    it.each([
      [{ email: 'x@test.com', password: 'secret123' }, 'missing name'],
      [{ name: 'X', email: 'not-an-email', password: 'secret123' }, 'invalid email'],
      [{ name: 'X', email: 'x@test.com', password: '123' }, 'short password'],
    ])('rejects invalid input (%s: %s)', async (body, _label) => {
      const res = await request(ctx.app).post('/api/auth/register').send(body);

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns a token for valid credentials', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'alice@test.com', password: 'secret123' });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ email: 'alice@test.com', role: 'user' });
    });

    it('returns the admin role for the seeded admin', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'admin@test.com', password: 'admin123' });

      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe('admin');
    });

    it('rejects a wrong password', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'alice@test.com', password: 'wrong-pass' });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid email or password/i);
    });

    it('rejects an unknown email with the same message', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'nobody@test.com', password: 'secret123' });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid email or password/i);
    });
  });

  describe('protected routes', () => {
    it('reject requests without a token', async () => {
      const res = await request(ctx.app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('reject requests with an invalid token', async () => {
      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', 'Bearer not-a-real-token');
      expect(res.status).toBe(401);
    });
  });
});
