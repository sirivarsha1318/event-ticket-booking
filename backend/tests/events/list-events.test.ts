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
const daysFromNow = (days: number) => secondsFromNow(days * 24 * 60 * 60);
const ids = (events: { id: string }[]) => events.map((e) => e.id);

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
    expect(ids(res.body.events)).toEqual([upcoming.id]);
  });

  it('orders events by start time, soonest first', async () => {
    // Inserted latest-first, so insertion order is the opposite of the expected order.
    const inThreeDays = await insertEvent({ startsAt: daysFromNow(3) });
    const inTwoDays = await insertEvent({ startsAt: daysFromNow(2) });
    const tomorrow = await insertEvent({ startsAt: daysFromNow(1) });
    const { token } = await createUserWithToken('USER');

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(ids(res.body.events)).toEqual([tomorrow.id, inTwoDays.id, inThreeDays.id]);
  });

  it('returns each event with the documented fields and price as a JSON number', async () => {
    const event = await insertEvent({
      code: 'QE-0001',
      name: 'The Weeknd',
      category: 'CONCERT',
      startsAt: daysFromNow(10),
      price: 49.5,
      seatsAvailable: 240,
      venue: 'SoFi Stadium',
      city: 'Los Angeles',
    });
    const { token } = await createUserWithToken('USER');

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.events[0]).toMatchObject({
      id: event.id,
      code: 'QE-0001',
      name: 'The Weeknd',
      category: 'CONCERT',
      startsAt: daysFromNow(10).toISOString(),
      price: 49.5,
      seatsAvailable: 240,
      venue: 'SoFi Stadium',
      city: 'Los Angeles',
    });
    // Check the raw JSON too: the price must be a number, not the string "49.5".
    expect(res.text).toContain('"price":49.5');
  });

  it('includes sold-out events with seatsAvailable 0', async () => {
    const soldOut = await insertEvent({ startsAt: daysFromNow(5), seatsAvailable: 0 });
    const { token } = await createUserWithToken('USER');

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0]).toMatchObject({ id: soldOut.id, seatsAvailable: 0 });
  });

  it('returns 200 with { events: [] } when there are only past events', async () => {
    await insertEvent({ startsAt: daysFromNow(-1) });
    await insertEvent({ startsAt: daysFromNow(-30) });
    const { token } = await createUserWithToken('USER');

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ events: [] });
  });

  it('returns the same ordered list to regular users and admins', async () => {
    await insertEvent({ startsAt: daysFromNow(3) });
    await insertEvent({ startsAt: daysFromNow(1) });
    await insertEvent({ startsAt: daysFromNow(2), seatsAvailable: 0 });
    const { token: userToken } = await createUserWithToken('USER');
    const { token: adminToken } = await createUserWithToken('ADMIN');

    const asUser = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    const asAdmin = await request(app).get('/api/events').set('Authorization', `Bearer ${adminToken}`);

    expect(asUser.status).toBe(200);
    expect(asAdmin.status).toBe(200);
    expect(asUser.body.events).toHaveLength(3);
    expect(asAdmin.body.events).toEqual(asUser.body.events);
  });
});
