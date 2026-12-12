import request from 'supertest';
import { createApp } from '../../src/app';
import { clock } from '../../src/lib/clock';
import { prisma } from '../../src/lib/prisma';
import { parseSmartQuery } from '../../src/modules/events/smart-search';
import { resetDatabase } from '../helpers/db';
import { createUserWithToken } from '../helpers/auth';
import { insertEvent } from '../helpers/events';

/** Wednesday 2 January 2030, midday UTC. */
const NOW = new Date('2030-01-02T12:00:00.000Z');

describe('parseSmartQuery', () => {
  it.each<[string, Record<string, unknown>]>([
    ['comedy in london under $50', { category: 'COMEDY', city: 'london', maxPrice: 50 }],
    ['concerts this weekend', { category: 'CONCERT', from: '2030-01-05', to: '2030-01-06' }],
    ['free events tomorrow', { maxPrice: 0, from: '2030-01-03', to: '2030-01-03' }],
    ['theatre between $20 and $60 next week', { category: 'THEATRE', minPrice: 20, maxPrice: 60, from: '2030-01-07', to: '2030-01-13' }],
    ['festivals in march', { category: 'FESTIVAL', from: '2030-03-01', to: '2030-03-31' }],
    ['over 100 in new york', { minPrice: 100, city: 'new york' }],
    ['stand-up gigs tonight', { category: 'COMEDY', from: '2030-01-02', to: '2030-01-02' }],
    ['tech summit in san francisco this month', { category: 'CONFERENCE', city: 'san francisco', from: '2030-01-02', to: '2030-01-31' }],
    ['nova rae', { q: 'nova rae' }],
    ['show me some events', {}],
    ['', {}],
  ])('understands "%s"', (text, expected) => {
    expect(parseSmartQuery(text, NOW)).toEqual(expected);
  });
});

describe('GET /api/events/smart-search', () => {
  const app = createApp();
  let token: string;
  const daysFromNow = (d: number) => new Date(NOW.getTime() + d * 24 * 60 * 60 * 1000);

  beforeEach(async () => {
    await resetDatabase();
    jest.spyOn(clock, 'now').mockReturnValue(NOW);
    ({ token } = await createUserWithToken('USER'));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns the events matching the sentence and how it was understood', async () => {
    const match = await insertEvent({ category: 'COMEDY', city: 'London', price: 35, startsAt: daysFromNow(3) });
    await insertEvent({ category: 'COMEDY', city: 'London', price: 80, startsAt: daysFromNow(4) });
    await insertEvent({ category: 'CONCERT', city: 'London', price: 30, startsAt: daysFromNow(5) });
    await insertEvent({ category: 'COMEDY', city: 'Paris', price: 20, startsAt: daysFromNow(6) });

    const res = await request(app)
      .get('/api/events/smart-search')
      .query({ q: 'comedy in london under $50' })
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.interpreted).toEqual({ category: 'COMEDY', city: 'london', maxPrice: 50 });
    expect(res.body.events.map((e: { id: string }) => e.id)).toEqual([match.id]);
  });

  it('returns all upcoming events for an empty sentence', async () => {
    await insertEvent({ startsAt: daysFromNow(1) });
    await insertEvent({ startsAt: daysFromNow(2) });

    const res = await request(app).get('/api/events/smart-search').query({ q: '' }).set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.interpreted).toEqual({});
    expect(res.body.events).toHaveLength(2);
  });

  it('requires a signed-in user', async () => {
    const res = await request(app).get('/api/events/smart-search').query({ q: 'comedy' });
    expect(res.status).toBe(401);
  });
});
