import request from 'supertest';
import { createApp } from '../../src/app';
import { clock } from '../../src/lib/clock';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';
import { createUserWithToken } from '../helpers/auth';
import { insertEvent } from '../helpers/events';

/** Fixed "now" for every test in this file. */
const NOW = new Date('2030-01-01T12:00:00.000Z');
const secondsFromNow = (seconds: number) => new Date(NOW.getTime() + seconds * 1000);

describe('GET /api/events', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
    jest.spyOn(clock, 'now').mockReturnValue(NOW);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns only events that start after now (startsAt > now)', async () => {
    await insertEvent({ code: 'PAST', startsAt: secondsFromNow(-1) });
    await insertEvent({ code: 'NOW', startsAt: secondsFromNow(0) });
    const upcoming = await insertEvent({ code: 'FUTURE', startsAt: secondsFromNow(1) });
    const { token } = await createUserWithToken('USER');

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e: { id: string }) => e.id)).toEqual([upcoming.id]);
  });
});
