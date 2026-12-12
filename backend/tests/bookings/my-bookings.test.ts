import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';
import { createUserWithToken } from '../helpers/auth';
import { insertEvent } from '../helpers/events';
import { insertBooking } from '../helpers/bookings';

describe('GET /api/bookings/me', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/bookings/me');
    expect(res.status).toBe(401);
  });

  it("returns only the signed-in user's bookings, newest first, with event details", async () => {
    const alice = await createUserWithToken('USER');
    const bob = await createUserWithToken('USER');
    const event = await insertEvent({ name: 'The Weeknd', venue: 'SoFi Stadium', city: 'Los Angeles' });
    const older = await insertBooking({ userId: alice.user.id, eventId: event.id, bookedAt: new Date('2029-01-01T00:00:00Z') });
    const newer = await insertBooking({
      userId: alice.user.id,
      eventId: event.id,
      bookedAt: new Date('2029-02-01T00:00:00Z'),
      status: 'CANCELLED',
      totalPrice: 49.5,
    });
    await insertBooking({ userId: bob.user.id, eventId: event.id });

    const res = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${alice.token}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings.map((b: { id: string }) => b.id)).toEqual([newer.id, older.id]);
    expect(res.body.bookings[0]).toMatchObject({
      status: 'CANCELLED',
      totalPrice: 49.5,
      event: { id: event.id, name: 'The Weeknd', venue: 'SoFi Stadium', city: 'Los Angeles' },
    });
  });

  it('returns { bookings: [] } when the user has no bookings', async () => {
    const { token } = await createUserWithToken('USER');

    const res = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ bookings: [] });
  });
});
