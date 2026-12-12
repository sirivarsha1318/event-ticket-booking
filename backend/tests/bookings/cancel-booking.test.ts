import request from 'supertest';
import { createApp } from '../../src/app';
import { clock } from '../../src/lib/clock';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';
import { createUserWithToken } from '../helpers/auth';
import { insertEvent } from '../helpers/events';
import { insertBooking } from '../helpers/bookings';

const NOW = new Date('2030-01-01T12:00:00.000Z');
const daysFromNow = (days: number) => new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000);
const UNKNOWN_ID = '00000000-0000-0000-0000-000000000000';

describe('POST /api/bookings/:id/cancel', () => {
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

  const cancel = (bookingId: string, token: string) =>
    request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${token}`);
  const seatsOf = async (id: string) => (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

  async function setup(startsAt = daysFromNow(10)) {
    const owner = await createUserWithToken('USER');
    const event = await insertEvent({ seatsAvailable: 8, startsAt });
    const booking = await insertBooking({ userId: owner.user.id, eventId: event.id, tickets: 2 });
    return { owner, event, booking };
  }

  it('cancels the booking for its owner and returns the tickets to the event', async () => {
    const { owner, event, booking } = await setup();

    const res = await cancel(booking.id, owner.token);

    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({ id: booking.id, status: 'CANCELLED' });
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).status).toBe('CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it.each([['another user', 'USER' as const], ['an admin', 'ADMIN' as const]])(
    "denies %s cancelling someone else's booking and leaves it unchanged",
    async (_label, role) => {
      const { event, booking } = await setup();
      const other = await createUserWithToken(role);

      const res = await cancel(booking.id, other.token);

      expect(res.status).toBe(403);
      expect(res.body.message).toBe('You can only cancel your own bookings');
      expect(await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).toEqual(booking);
      expect(await seatsOf(event.id)).toBe(8);
    },
  );

  it('returns 409 when the booking is already cancelled and does not return seats twice', async () => {
    const { owner, event, booking } = await setup();
    await cancel(booking.id, owner.token);

    const res = await cancel(booking.id, owner.token);

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('This booking is already cancelled');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it.each([
    ['has already started', -1],
    ['starts exactly now', 0],
  ])('returns 400 when the event %s and leaves the booking unchanged', async (_label, offsetMs) => {
    const { owner, event, booking } = await setup(new Date(NOW.getTime() + offsetMs));

    const res = await cancel(booking.id, owner.token);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Bookings cannot be cancelled after the event has started');
    expect(await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).toEqual(booking);
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('returns 404 when the booking does not exist', async () => {
    const { owner } = await createUserWithToken('USER').then((owner) => ({ owner }));

    const res = await cancel(UNKNOWN_ID, owner.token);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Booking not found');
  });
});
