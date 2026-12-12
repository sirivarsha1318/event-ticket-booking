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
});
