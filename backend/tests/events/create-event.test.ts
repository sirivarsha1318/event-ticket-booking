import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';
import { createUserWithToken } from '../helpers/auth';
import { validEventInput } from '../helpers/fixtures';

describe('POST /api/events', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns 403 for a regular user and creates no event', async () => {
    const { token } = await createUserWithToken('USER');

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(validEventInput());

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Admin access required');
    expect(await prisma.event.count()).toBe(0);
  });

  it('returns 201 for an admin and saves every submitted field', async () => {
    const { token } = await createUserWithToken('ADMIN');
    const input = validEventInput();

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(input);

    expect(res.status).toBe(201);
    expect(res.body.event).toEqual({
      ...input,
      id: expect.any(String),
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });

    const saved = await prisma.event.findUniqueOrThrow({ where: { id: res.body.event.id } });
    expect(saved).toMatchObject({
      code: input.code,
      name: input.name,
      subtitle: input.subtitle,
      category: input.category,
      seatsAvailable: input.seatsAvailable,
      venue: input.venue,
      city: input.city,
      imageUrl: input.imageUrl,
      description: input.description,
      featured: input.featured,
    });
    expect(saved.startsAt.toISOString()).toBe(input.startsAt);
    expect(saved.price.toNumber()).toBe(input.price);
  });

  describe('duplicate event codes', () => {
    async function createOriginal(token: string) {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventInput());
      return prisma.event.findUniqueOrThrow({ where: { id: res.body.event.id } });
    }

    it('returns 409 when the code already exists and leaves the original unchanged', async () => {
      const { token } = await createUserWithToken('ADMIN');
      const original = await createOriginal(token);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...validEventInput(), name: 'A different event' });

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('An event with this code already exists');
      expect(await prisma.event.count()).toBe(1);
      expect(await prisma.event.findUniqueOrThrow({ where: { id: original.id } })).toEqual(original);
    });

    it('treats codes as case-insensitive and ignores surrounding spaces', async () => {
      const { token } = await createUserWithToken('ADMIN');
      const original = await createOriginal(token);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...validEventInput(), code: '  evt-001 ' });

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('An event with this code already exists');
      expect(await prisma.event.count()).toBe(1);
      expect(await prisma.event.findUniqueOrThrow({ where: { id: original.id } })).toEqual(original);
    });

    it('stores new codes trimmed and in uppercase', async () => {
      const { token } = await createUserWithToken('ADMIN');

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...validEventInput(), code: '  evt-002 ' });

      expect(res.status).toBe(201);
      expect(res.body.event.code).toBe('EVT-002');
    });
  });

  describe('missing required fields', () => {
    it.each([
      ['code', 'Event code is required'],
      ['name', 'Name is required'],
      ['category', 'Category is required'],
      ['startsAt', 'Start date and time is required'],
      ['price', 'Price is required'],
      ['seatsAvailable', 'Seats available is required'],
      ['venue', 'Venue is required'],
      ['city', 'City is required'],
    ])('returns 400 when %s is missing', async (field, message) => {
      const { token } = await createUserWithToken('ADMIN');
      const input: Record<string, unknown> = validEventInput();
      delete input[field];

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(input);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe(message);
      expect(await prisma.event.count()).toBe(0);
    });
  });

  describe('invalid values', () => {
    it.each([
      ['category', 'OPERA', 'Category must be one of: CONCERT, CONFERENCE, FESTIVAL, COMEDY, SPORTS, THEATRE'],
      ['startsAt', 'not-a-date', 'Start date and time must be a valid date'],
      ['startsAt', '2027-13-45T20:00:00Z', 'Start date and time must be a valid date'],
      ['price', -1, 'Price cannot be negative'],
      ['price', 10.555, 'Price can have at most 2 decimal places'],
      ['price', '89', 'Price must be a number'],
      ['seatsAvailable', -1, 'Seats available cannot be negative'],
      ['seatsAvailable', 2.5, 'Seats available must be a whole number'],
      ['seatsAvailable', '240', 'Seats available must be a number'],
    ])('returns 400 when %s is %p', async (field, value, message) => {
      const { token } = await createUserWithToken('ADMIN');

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...validEventInput(), [field]: value });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe(message);
      expect(await prisma.event.count()).toBe(0);
    });

    it.each([
      ['code', 'Event code is required'],
      ['name', 'Name is required'],
      ['startsAt', 'Start date and time is required'],
      ['venue', 'Venue is required'],
      ['city', 'City is required'],
    ])('returns 400 when %s contains only spaces', async (field, message) => {
      const { token } = await createUserWithToken('ADMIN');

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...validEventInput(), [field]: '   ' });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe(message);
      expect(await prisma.event.count()).toBe(0);
    });
  });

  describe('accepted boundary values', () => {
    it.each([
      ['a sold-out event', { seatsAvailable: 0 }],
      ['a free event', { price: 0 }],
      ['a price with two decimal places', { price: 49.99 }],
    ])('returns 201 for %s', async (_label, override) => {
      const { token } = await createUserWithToken('ADMIN');

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...validEventInput(), ...override });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject(override);
    });
  });
});
