import request from 'supertest';
import { auth, createEvent, setupTestApp, TestContext } from './helpers';

describe('GET /api/events/search', () => {
  let ctx: TestContext;

  const codes = (body: Array<{ code: string }>) => body.map((e) => e.code).sort();

  beforeEach(async () => {
    ctx = await setupTestApp();
    await createEvent(ctx.app, ctx.adminToken, {
      code: 'JAZZ', name: 'Jazz Evening', venue: 'Blue Hall', category: 'concert',
      date: '2030-03-10T19:00:00.000Z', price: 30,
    });
    await createEvent(ctx.app, ctx.adminToken, {
      code: 'DEVCONF', name: 'DevConf 2030', venue: 'Expo Centre', category: 'conference',
      date: '2030-04-20T09:00:00.000Z', price: 250,
    });
    await createEvent(ctx.app, ctx.adminToken, {
      code: 'DERBY', name: 'City Derby', venue: 'City Stadium', category: 'sports',
      date: '2030-05-05T15:00:00.000Z', price: 75,
    });
    await createEvent(ctx.app, ctx.adminToken, {
      code: 'HAMLET', name: 'Hamlet', venue: 'Blue Hall', category: 'theatre',
      date: '2030-07-01T18:30:00.000Z', price: 45,
    });
  });

  const search = (query: Record<string, string>) =>
    request(ctx.app).get('/api/events/search').query(query).set(auth(ctx.userToken));

  it('matches name partially and case-insensitively', async () => {
    const res = await search({ name: 'jazz' });
    expect(res.status).toBe(200);
    expect(codes(res.body)).toEqual(['JAZZ']);
  });

  it('filters by venue', async () => {
    const res = await search({ venue: 'blue hall' });
    expect(codes(res.body)).toEqual(['HAMLET', 'JAZZ']);
  });

  it('filters by category', async () => {
    const res = await search({ category: 'sports' });
    expect(codes(res.body)).toEqual(['DERBY']);
  });

  it('filters by date range (inclusive)', async () => {
    const res = await search({ from: '2030-04-01', to: '2030-05-31' });
    expect(codes(res.body)).toEqual(['DERBY', 'DEVCONF']);
  });

  it('filters by price range (inclusive)', async () => {
    const res = await search({ minPrice: '30', maxPrice: '75' });
    expect(codes(res.body)).toEqual(['DERBY', 'HAMLET', 'JAZZ']);
  });

  it('combines several filters', async () => {
    const res = await search({ venue: 'Blue', maxPrice: '40' });
    expect(codes(res.body)).toEqual(['JAZZ']);
  });

  it('returns every upcoming event when no filters are given', async () => {
    const res = await search({});
    expect(res.body).toHaveLength(4);
  });

  it('never returns events that have already started', async () => {
    ctx.clock.set('2030-04-01T00:00:00.000Z');
    const res = await search({ venue: 'Blue Hall' });
    expect(codes(res.body)).toEqual(['HAMLET']);
  });

  it('rejects an invalid filter value', async () => {
    const res = await search({ minPrice: 'cheap' });
    expect(res.status).toBe(400);
  });

  it('rejects an unknown category', async () => {
    const res = await search({ category: 'circus' });
    expect(res.status).toBe(400);
  });

  it('requires authentication', async () => {
    const res = await request(ctx.app).get('/api/events/search');
    expect(res.status).toBe(401);
  });
});
