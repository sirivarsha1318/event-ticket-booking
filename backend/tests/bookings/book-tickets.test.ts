import request from 'supertest';
import { createApp } from '../../src/app';
import { clock } from '../../src/lib/clock';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';
import { createUserWithToken } from '../helpers/auth';
import { insertEvent } from '../helpers/events';

const NOW = new Date('2030-01-01T12:00:00.000Z');
const daysFromNow = (days: number) => new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000);
const UNKNOWN_ID = '00000000-0000-0000-0000-000000000000';

describe('POST /api/events/:id/book', () => {
  const app = createApp();
  let token: string;
  let userId: string;

  beforeEach(async () => {
    await resetDatabase();
    jest.spyOn(clock, 'now').mockReturnValue(NOW);
    const created = await createUserWithToken('USER');
    token = created.token;
    userId = created.user.id;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const book = (eventId: string, body: unknown, authToken = token) =>
    request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${authToken}`).send(body as object);
  const seatsOf = async (id: string) => (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

  it('books tickets, stores the booking and reduces seats by the number booked', async () => {
    const event = await insertEvent({ price: 89, seatsAvailable: 240, startsAt: daysFromNow(10) });

    const res = await book(event.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({
      id: expect.any(String),
      eventId: event.id,
      tickets: 2,
      totalPrice: 178,
      status: 'CONFIRMED',
      bookedAt: expect.any(String),
    });
    expect(res.body.booking.event).toMatchObject({ id: event.id, seatsAvailable: 238 });
    expect(await seatsOf(event.id)).toBe(238);

    const saved = await prisma.booking.findUniqueOrThrow({ where: { id: res.body.booking.id } });
    expect(saved).toMatchObject({ userId, eventId: event.id, tickets: 2, status: 'CONFIRMED' });
    expect(saved.totalPrice.toNumber()).toBe(178);
    expect(saved.bookedAt.toISOString()).toBe(NOW.toISOString());
  });

  it('keeps the total price from the time of booking when the event price changes later', async () => {
    const event = await insertEvent({ price: 49.5, startsAt: daysFromNow(10) });
    const res = await book(event.id, { tickets: 3 });

    await prisma.event.update({ where: { id: event.id }, data: { price: 99 } });

    const saved = await prisma.booking.findUniqueOrThrow({ where: { id: res.body.booking.id } });
    expect(saved.totalPrice.toNumber()).toBe(148.5);
  });

  it('allows booking exactly the remaining seats, leaving the event sold out', async () => {
    const event = await insertEvent({ seatsAvailable: 3, startsAt: daysFromNow(10) });

    const res = await book(event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('returns 404 when the event does not exist', async () => {
    const res = await book(UNKNOWN_ID, { tickets: 1 });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Event not found');
  });

  it.each([
    [{}, 'Tickets is required'],
    [{ tickets: '2' }, 'Tickets must be a number'],
    [{ tickets: 1.5 }, 'Tickets must be a whole number'],
    [{ tickets: 0 }, 'Tickets must be at least 1'],
    [{ tickets: -1 }, 'Tickets must be at least 1'],
  ])('returns 400 for %p and leaves seats unchanged', async (body, message) => {
    const event = await insertEvent({ seatsAvailable: 10, startsAt: daysFromNow(10) });

    const res = await book(event.id, body);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe(message);
    expect(await seatsOf(event.id)).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('returns 400 when more tickets are requested than seats available, leaving seats unchanged', async () => {
    const event = await insertEvent({ seatsAvailable: 3, startsAt: daysFromNow(10) });

    const res = await book(event.id, { tickets: 4 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Only 3 seats available');
    expect(await seatsOf(event.id)).toBe(3);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('returns 400 for a sold-out event', async () => {
    const event = await insertEvent({ seatsAvailable: 0, startsAt: daysFromNow(10) });

    const res = await book(event.id, { tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('This event is sold out');
    expect(await prisma.booking.count()).toBe(0);
  });

  it.each([
    ['already started', -1],
    ['starts exactly now', 0],
  ])('returns 400 for an event that %s', async (_label, offsetMs) => {
    const event = await insertEvent({ seatsAvailable: 10, startsAt: new Date(NOW.getTime() + offsetMs) });

    const res = await book(event.id, { tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('This event has already started');
    expect(await seatsOf(event.id)).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('never oversells when two users book the last seat at the same time', async () => {
    const event = await insertEvent({ seatsAvailable: 1, startsAt: daysFromNow(10) });
    const { token: otherToken } = await createUserWithToken('USER');

    const results = await Promise.all([book(event.id, { tickets: 1 }), book(event.id, { tickets: 1 }, otherToken)]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
    expect(await seatsOf(event.id)).toBe(0);
    expect(await prisma.booking.count()).toBe(1);
  });
});
