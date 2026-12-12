import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';
import { createUserWithToken } from '../helpers/auth';
import { insertEvent } from '../helpers/events';

describe('GET /api/events/:id', () => {
  const app = createApp();
  let token: string;

  beforeEach(async () => {
    await resetDatabase();
    ({ token } = await createUserWithToken('USER'));
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns one event with price as a number', async () => {
    const event = await insertEvent({ name: 'The Weeknd', price: 49.5 });

    const res = await request(app).get(`/api/events/${event.id}`).set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ id: event.id, name: 'The Weeknd', price: 49.5 });
  });

  it('also returns past events, so the booking page can show them as ended', async () => {
    const past = await insertEvent({ startsAt: new Date(Date.now() - 24 * 60 * 60 * 1000) });

    const res = await request(app).get(`/api/events/${past.id}`).set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.event.id).toBe(past.id);
  });

  it('returns 404 when the event does not exist', async () => {
    const res = await request(app)
      .get('/api/events/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Event not found');
  });
});
