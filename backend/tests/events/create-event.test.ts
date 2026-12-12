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
});
