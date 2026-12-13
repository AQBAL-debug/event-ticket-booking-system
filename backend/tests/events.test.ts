import request from 'supertest';
import { auth, createEvent, eventPayload, setupTestApp, TestContext } from './helpers';

describe('Events API', () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await setupTestApp();
  });

  describe('POST /api/events', () => {
    it('lets an admin create an event with every required field', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set(auth(ctx.adminToken))
        .send(eventPayload());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        code: 'ROCK-2030',
        name: 'Rock Night',
        venue: 'City Arena',
        category: 'concert',
        date: '2030-06-15T19:00:00.000Z',
        price: 49.99,
        seatsAvailable: 100,
      });
    });

    it('forbids regular users from creating events', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set(auth(ctx.userToken))
        .send(eventPayload());

      expect(res.status).toBe(403);
    });

    it('rejects a duplicate event code with a clear error', async () => {
      await createEvent(ctx.app, ctx.adminToken, { code: 'DUP-1' });

      const res = await request(ctx.app)
        .post('/api/events')
        .set(auth(ctx.adminToken))
        .send(eventPayload({ code: 'DUP-1', name: 'Another' }));

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code .*DUP-1.* already exists/i);
    });

    it.each([
      [{ name: '' }, 'empty name'],
      [{ category: 'circus' }, 'unknown category'],
      [{ price: -5 }, 'negative price'],
      [{ seatsAvailable: 2.5 }, 'fractional seats'],
      [{ seatsAvailable: -1 }, 'negative seats'],
      [{ date: 'not-a-date' }, 'invalid date'],
      [{ code: undefined }, 'missing code'],
    ])('rejects invalid input %j (%s)', async (override, _label) => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set(auth(ctx.adminToken))
        .send(eventPayload(override));

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events, soonest first', async () => {
      await createEvent(ctx.app, ctx.adminToken, { code: 'LATE', date: '2030-09-01T10:00:00.000Z' });
      await createEvent(ctx.app, ctx.adminToken, { code: 'SOON', date: '2030-02-01T10:00:00.000Z' });
      await createEvent(ctx.app, ctx.adminToken, { code: 'MID', date: '2030-05-01T10:00:00.000Z' });

      ctx.clock.set('2030-03-01T00:00:00.000Z'); // "SOON" is now in the past

      const res = await request(ctx.app).get('/api/events').set(auth(ctx.userToken));

      expect(res.status).toBe(200);
      expect(res.body.map((e: { code: string }) => e.code)).toEqual(['MID', 'LATE']);
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns a single event', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken);

      const res = await request(ctx.app).get(`/api/events/${event.id}`).set(auth(ctx.userToken));

      expect(res.status).toBe(200);
      expect(res.body.code).toBe('ROCK-2030');
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).get('/api/events/9999').set(auth(ctx.userToken));
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update event details', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken);

      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(auth(ctx.adminToken))
        .send({ name: 'Rock Night Deluxe', price: 59.5 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Rock Night Deluxe', price: 59.5, venue: 'City Arena' });
    });

    it('allows an event to keep its own code', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, { code: 'KEEP' });

      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(auth(ctx.adminToken))
        .send({ code: 'KEEP', name: 'Renamed' });

      expect(res.status).toBe(200);
    });

    it("rejects changing the code to another event's code", async () => {
      await createEvent(ctx.app, ctx.adminToken, { code: 'TAKEN' });
      const event = await createEvent(ctx.app, ctx.adminToken, { code: 'MINE' });

      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(auth(ctx.adminToken))
        .send({ code: 'TAKEN' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists/i);
    });

    it('forbids regular users', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken);

      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(auth(ctx.userToken))
        .send({ name: 'Hacked' });

      expect(res.status).toBe(403);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app)
        .put('/api/events/9999')
        .set(auth(ctx.adminToken))
        .send({ name: 'Ghost' });

      expect(res.status).toBe(404);
    });

    it('rejects invalid updates', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken);

      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(auth(ctx.adminToken))
        .send({ price: 'free' });

      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken);

      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(auth(ctx.adminToken));
      expect(res.status).toBe(204);

      const after = await request(ctx.app).get(`/api/events/${event.id}`).set(auth(ctx.userToken));
      expect(after.status).toBe(404);
    });

    it('forbids regular users', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken);

      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(auth(ctx.userToken));
      expect(res.status).toBe(403);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).delete('/api/events/9999').set(auth(ctx.adminToken));
      expect(res.status).toBe(404);
    });
  });
});
