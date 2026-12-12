import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';

describe('POST /api/auth/login', () => {
  const app = createApp();

  const registeredUser = {
    name: 'Test User',
    email: 'test.user@example.com',
    password: 'secret123',
  };

  beforeEach(async () => {
    await resetDatabase();
    await request(app).post('/api/auth/register').send(registeredUser);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns 200 with a JWT and the user when the credentials are correct', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: registeredUser.email, password: registeredUser.password });

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: registeredUser.name,
      email: registeredUser.email,
      role: 'USER',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);

    // The token must be signed with our secret and identify the user.
    const payload = jwt.verify(res.body.token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
    expect(payload.sub).toBe(res.body.user.id);
    expect(payload.role).toBe('USER');
  });

  describe('invalid credentials', () => {
    it('returns 401 when the password is wrong', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: registeredUser.email, password: 'wrong-password' });

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid email or password');
      expect(res.body.token).toBeUndefined();
    });

    it('returns the same 401 when the email is not registered, so accounts cannot be discovered', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: registeredUser.password });

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid email or password');
      expect(res.body.token).toBeUndefined();
    });
  });

  it('ignores capitalisation and surrounding spaces in the email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: '  Test.User@EXAMPLE.com  ', password: registeredUser.password });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(registeredUser.email);
  });

  describe('missing fields', () => {
    it('returns 400 when the email is missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ password: registeredUser.password });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Email is required');
    });

    it('returns 400 when the password is missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: registeredUser.email });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Password is required');
    });
  });
});
