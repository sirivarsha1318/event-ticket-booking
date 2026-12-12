import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';
import { createUserWithToken } from '../helpers/auth';
import { insertEvent } from '../helpers/events';
import { insertBooking } from '../helpers/bookings';

const UNKNOWN_ID = '00000000-0000-0000-0000-000000000000';

describe('Admin event management', () => {
  const app = createApp();
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await resetDatabase();
    ({ token: adminToken } = await createUserWithToken('ADMIN'));
    ({ token: userToken } = await createUserWithToken('USER'));
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  describe('PUT /api/events/:id', () => {
    it('returns 403 for a regular user and leaves the event unchanged', async () => {
      const event = await insertEvent({ name: 'Original' });

      const res = await request(app).put(`/api/events/${event.id}`).set(auth(userToken)).send({ name: 'Hacked' });

      expect(res.status).toBe(403);
      expect(res.body.message).toBe('Admin access required');
      expect(await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).toEqual(event);
    });

    it('updates the given fields for an admin and saves them', async () => {
      const event = await insertEvent({ name: 'Original', price: 50, city: 'London' });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set(auth(adminToken))
        .send({ name: 'Updated Name', price: 75.5 });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({ id: event.id, name: 'Updated Name', price: 75.5, city: 'London' });
      const saved = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(saved.name).toBe('Updated Name');
      expect(saved.price.toNumber()).toBe(75.5);
      expect(saved.city).toBe('London');
    });

    it('returns 404 when the event does not exist', async () => {
      const res = await request(app).put(`/api/events/${UNKNOWN_ID}`).set(auth(adminToken)).send({ name: 'X' });

      expect(res.status).toBe(404);
      expect(res.body.message).toBe('Event not found');
    });

    it("returns 409 when changing the code to another event's code (case-insensitive)", async () => {
      await insertEvent({ code: 'EVT-001' });
      const event = await insertEvent({ code: 'EVT-002' });

      const res = await request(app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ code: ' evt-001 ' });

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('An event with this code already exists');
      expect(await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).toEqual(event);
    });

    it('allows an event to keep its own code', async () => {
      const event = await insertEvent({ code: 'EVT-001' });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set(auth(adminToken))
        .send({ code: 'evt-001', name: 'Renamed' });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({ code: 'EVT-001', name: 'Renamed' });
    });

    it('returns 400 for an invalid value and leaves the event unchanged', async () => {
      const event = await insertEvent();

      const res = await request(app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ price: -1 });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Price cannot be negative');
      expect(await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).toEqual(event);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('returns 403 for a regular user and keeps the event', async () => {
      const event = await insertEvent();

      const res = await request(app).delete(`/api/events/${event.id}`).set(auth(userToken));

      expect(res.status).toBe(403);
      expect(await prisma.event.count()).toBe(1);
    });

    it('deletes the event for an admin and returns 204', async () => {
      const event = await insertEvent();

      const res = await request(app).delete(`/api/events/${event.id}`).set(auth(adminToken));

      expect(res.status).toBe(204);
      expect(await prisma.event.findUnique({ where: { id: event.id } })).toBeNull();
    });

    it('returns 404 when the event does not exist', async () => {
      const res = await request(app).delete(`/api/events/${UNKNOWN_ID}`).set(auth(adminToken));

      expect(res.status).toBe(404);
      expect(res.body.message).toBe('Event not found');
    });

    it('returns 409 and keeps the event when it has bookings', async () => {
      const event = await insertEvent();
      const { user } = await createUserWithToken('USER');
      await insertBooking({ userId: user.id, eventId: event.id });

      const res = await request(app).delete(`/api/events/${event.id}`).set(auth(adminToken));

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('This event has bookings and cannot be deleted');
      expect(await prisma.event.count()).toBe(1);
      expect(await prisma.booking.count()).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('returns 403 for a regular user and leaves seats unchanged', async () => {
      const event = await insertEvent({ seatsAvailable: 10 });

      const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(userToken)).send({ seats: 50 });

      expect(res.status).toBe(403);
      expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(10);
    });

    it('adds seats for an admin and returns the updated event', async () => {
      const event = await insertEvent({ seatsAvailable: 10 });

      const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(adminToken)).send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({ id: event.id, seatsAvailable: 60 });
      expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(60);
    });

    it('can reopen a sold-out event', async () => {
      const event = await insertEvent({ seatsAvailable: 0 });

      const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(adminToken)).send({ seats: 1 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(1);
    });

    it('returns 404 when the event does not exist', async () => {
      const res = await request(app).post(`/api/events/${UNKNOWN_ID}/add-seats`).set(auth(adminToken)).send({ seats: 5 });

      expect(res.status).toBe(404);
      expect(res.body.message).toBe('Event not found');
    });

    it.each([
      [{}, 'Seats is required'],
      [{ seats: '10' }, 'Seats must be a number'],
      [{ seats: 2.5 }, 'Seats must be a whole number'],
      [{ seats: 0 }, 'Seats must be at least 1'],
      [{ seats: -5 }, 'Seats must be at least 1'],
    ])('returns 400 for %p and leaves seats unchanged', async (body, message) => {
      const event = await insertEvent({ seatsAvailable: 10 });

      const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(adminToken)).send(body);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe(message);
      expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(10);
    });
  });
});
