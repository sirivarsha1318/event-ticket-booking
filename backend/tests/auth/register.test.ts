import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';

describe('POST /api/auth/register', () => {
  const app = createApp();

  const validUser = {
    name: 'Test User',
    email: 'test.user@example.com',
    password: 'secret123',
  };

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates a user and returns 201 with id, name and email but no password', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: validUser.name,
      email: validUser.email,
    });

    // Neither the password nor its hash may ever leave the server.
    const body = JSON.stringify(res.body);
    expect(body).not.toContain(validUser.password);
    expect(body).not.toMatch(/password/i);

    const saved = await prisma.user.findUnique({ where: { email: validUser.email } });
    expect(saved).not.toBeNull();
    expect(saved?.id).toBe(res.body.user.id);
  });
});
