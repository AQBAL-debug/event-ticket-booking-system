import request from 'supertest';
import { auth, createEvent, setupTestApp, TestContext } from './helpers';

describe('Bookings API', () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await setupTestApp();
  });

  const book = (eventId: number, token: string, body: unknown) =>
    request(ctx.app).post(`/api/events/${eventId}/book`).set(auth(token)).send(body as object);

  const seatsOf = async (eventId: number) =>
    (await request(ctx.app).get(`/api/events/${eventId}`).set(auth(ctx.userToken))).body.seatsAvailable;

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores the booking record and reduces seats', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, { price: 49.99, seatsAvailable: 10 });

      const res = await book(event.id, ctx.userToken, { tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        eventId: event.id,
        tickets: 3,
        totalPrice: 149.97,
        status: 'confirmed',
        bookedAt: '2030-01-01T10:00:00.000Z',
      });
      expect(res.body.userId).toEqual(expect.any(Number));
      expect(await seatsOf(event.id)).toBe(7);
    });

    it('allows booking every remaining seat', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, { seatsAvailable: 4 });

      const res = await book(event.id, ctx.userToken, { tickets: 4 });

      expect(res.status).toBe(201);
      expect(await seatsOf(event.id)).toBe(0);
    });

    it('keeps the price paid even if the event price changes later', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, { price: 20 });
      await book(event.id, ctx.userToken, { tickets: 2 });

      await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(auth(ctx.adminToken))
        .send({ price: 99 });

      const mine = await request(ctx.app).get('/api/bookings/me').set(auth(ctx.userToken));
      expect(mine.body[0].totalPrice).toBe(40);
    });

    it.each([
      [{ tickets: 0 }, 'zero'],
      [{ tickets: -2 }, 'negative'],
      [{ tickets: 1.5 }, 'fractional'],
      [{ tickets: '2' }, 'a string'],
      [{}, 'missing'],
    ])('rejects a ticket count that is %j (%s) and leaves seats unchanged', async (body, _label) => {
      const event = await createEvent(ctx.app, ctx.adminToken, { seatsAvailable: 10 });

      const res = await book(event.id, ctx.userToken, body);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/whole number of at least 1/i);
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('rejects more tickets than seats available and leaves seats unchanged', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, { seatsAvailable: 5 });

      const res = await book(event.id, ctx.userToken, { tickets: 6 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/only 5 seats? available/i);
      expect(await seatsOf(event.id)).toBe(5);
    });

    it('rejects booking a sold-out event', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, { seatsAvailable: 0 });

      const res = await book(event.id, ctx.userToken, { tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/sold out/i);
    });

    it('rejects booking an event that has already started', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, { date: '2030-02-01T10:00:00.000Z' });
      ctx.clock.set('2030-02-01T10:00:00.000Z'); // exactly at start time

      const res = await book(event.id, ctx.userToken, { tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started|past/i);
      expect(await seatsOf(event.id)).toBe(100);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await book(9999, ctx.userToken, { tickets: 1 });
      expect(res.status).toBe(404);
    });

    it('requires authentication', async () => {
      const res = await request(ctx.app).post('/api/events/1/book').send({ tickets: 1 });
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('lets an admin add seats', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, { seatsAvailable: 10 });

      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(auth(ctx.adminToken))
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it('forbids regular users', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken);

      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(auth(ctx.userToken))
        .send({ seats: 50 });

      expect(res.status).toBe(403);
    });

    it.each([[{ seats: 0 }], [{ seats: -3 }], [{ seats: 2.5 }], [{}]])(
      'rejects an invalid seat count %j',
      async (body) => {
        const event = await createEvent(ctx.app, ctx.adminToken, { seatsAvailable: 10 });

        const res = await request(ctx.app)
          .post(`/api/events/${event.id}/add-seats`)
          .set(auth(ctx.adminToken))
          .send(body);

        expect(res.status).toBe(400);
        expect(await seatsOf(event.id)).toBe(10);
      },
    );

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app)
        .post('/api/events/9999/add-seats')
        .set(auth(ctx.adminToken))
        .send({ seats: 5 });

      expect(res.status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it("lists only the logged-in user's bookings, newest first, with event details", async () => {
      const first = await createEvent(ctx.app, ctx.adminToken, { code: 'A', name: 'Event A' });
      const second = await createEvent(ctx.app, ctx.adminToken, { code: 'B', name: 'Event B' });

      await book(first.id, ctx.userToken, { tickets: 1 });
      ctx.clock.set('2030-01-02T10:00:00.000Z');
      await book(second.id, ctx.userToken, { tickets: 2 });
      await book(first.id, ctx.otherUserToken, { tickets: 5 });

      const res = await request(ctx.app).get('/api/bookings/me').set(auth(ctx.userToken));

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0]).toMatchObject({ tickets: 2, event: { code: 'B', name: 'Event B' } });
      expect(res.body[1]).toMatchObject({ tickets: 1, event: { code: 'A', name: 'Event A' } });
    });

    it('returns an empty list for a user with no bookings', async () => {
      const res = await request(ctx.app).get('/api/bookings/me').set(auth(ctx.userToken));
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('requires authentication', async () => {
      const res = await request(ctx.app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    const cancel = (bookingId: number, token: string) =>
      request(ctx.app).post(`/api/bookings/${bookingId}/cancel`).set(auth(token));

    it('cancels the booking and returns its tickets to the event', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, { seatsAvailable: 10 });
      const booking = (await book(event.id, ctx.userToken, { tickets: 4 })).body;

      const res = await cancel(booking.id, ctx.userToken);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('cancelled');
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('cannot cancel the same booking twice', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, { seatsAvailable: 10 });
      const booking = (await book(event.id, ctx.userToken, { tickets: 4 })).body;
      await cancel(booking.id, ctx.userToken);

      const res = await cancel(booking.id, ctx.userToken);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already cancelled/i);
      expect(await seatsOf(event.id)).toBe(10);
    });

    it("forbids cancelling another user's booking", async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, { seatsAvailable: 10 });
      const booking = (await book(event.id, ctx.userToken, { tickets: 4 })).body;

      const res = await cancel(booking.id, ctx.otherUserToken);

      expect(res.status).toBe(403);
      expect(await seatsOf(event.id)).toBe(6);
    });

    it('forbids cancelling once the event has started', async () => {
      const event = await createEvent(ctx.app, ctx.adminToken, {
        seatsAvailable: 10,
        date: '2030-02-01T10:00:00.000Z',
      });
      const booking = (await book(event.id, ctx.userToken, { tickets: 4 })).body;
      ctx.clock.set('2030-02-01T10:00:01.000Z');

      const res = await cancel(booking.id, ctx.userToken);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started/i);
    });

    it('returns 404 for an unknown booking', async () => {
      const res = await cancel(9999, ctx.userToken);
      expect(res.status).toBe(404);
    });
  });
});
