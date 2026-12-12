import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';
import { verifyPassword } from '../../src/modules/auth/password';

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

  it('returns 409 when the email is already registered', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('An account with this email already exists');
  });

  it('treats emails with different capitalisation or surrounding spaces as the same', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: '  Test.User@EXAMPLE.com  ' });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('An account with this email already exists');
    expect(await prisma.user.count()).toBe(1);
  });

  describe('missing fields', () => {
    it('returns 400 when the name is missing', async () => {
      const { name, ...withoutName } = validUser;

      const res = await request(app).post('/api/auth/register').send(withoutName);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Name is required');
      expect(await prisma.user.count()).toBe(0);
    });

    it('returns 400 when the name contains only spaces', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, name: '   ' });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Name is required');
      expect(await prisma.user.count()).toBe(0);
    });

    it('returns 400 when the email is missing', async () => {
      const { email, ...withoutEmail } = validUser;

      const res = await request(app).post('/api/auth/register').send(withoutEmail);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Email is required');
      expect(await prisma.user.count()).toBe(0);
    });

    it('returns 400 when the password is missing', async () => {
      const { password, ...withoutPassword } = validUser;

      const res = await request(app).post('/api/auth/register').send(withoutPassword);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Password is required');
      expect(await prisma.user.count()).toBe(0);
    });
  });

  describe('email format', () => {
    it.each(['not-an-email', 'missing-at.example.com', 'user@', '@example.com', 'user@example'])(
      'returns 400 for the invalid email "%s"',
      async (email) => {
        const res = await request(app)
          .post('/api/auth/register')
          .send({ ...validUser, email });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe('Please enter a valid email address');
        expect(await prisma.user.count()).toBe(0);
      },
    );
  });

  describe('password length', () => {
    it('returns 400 when the password has 7 characters', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, password: '1234567' });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Password must be at least 8 characters');
      expect(await prisma.user.count()).toBe(0);
    });

    it('accepts a password with exactly 8 characters', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, password: '12345678' });

      expect(res.status).toBe(201);
    });
  });

  describe('password storage', () => {
    it('stores a hash that the password verifier accepts, never the plain password', async () => {
      await request(app).post('/api/auth/register').send(validUser);

      const saved = await prisma.user.findUniqueOrThrow({ where: { email: validUser.email } });

      expect(saved.passwordHash).not.toBe(validUser.password);
      expect(saved.passwordHash).not.toContain(validUser.password);
      expect(await verifyPassword(validUser.password, saved.passwordHash)).toBe(true);
      expect(await verifyPassword('wrong-password', saved.passwordHash)).toBe(false);
    });
  });
});
