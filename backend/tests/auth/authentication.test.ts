import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';
import { signToken } from '../../src/lib/jwt';

describe('Authentication on protected routes', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns 401 when GET /api/events is called without an Authorization header', async () => {
    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Authentication required');
  });

  describe('invalid token', () => {
    it('returns 401 when the token payload was altered after signing', async () => {
      const token = signToken({ sub: 'some-user-id', role: 'USER' });
      const [header, payload, signature] = token.split('.');

      // Change role to ADMIN but keep the original signature.
      const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
      const forgedPayload = Buffer.from(JSON.stringify({ ...claims, role: 'ADMIN' })).toString('base64url');
      const tampered = [header, forgedPayload, signature].join('.');

      const res = await request(app).get('/api/events').set('Authorization', `Bearer ${tampered}`);

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid or expired token');
    });

    it('returns 401 when the token is not a JWT at all', async () => {
      const res = await request(app).get('/api/events').set('Authorization', 'Bearer not-a-real-token');

      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Invalid or expired token');
    });
  });

  it('returns 401 when the token is correctly signed but expired', async () => {
    const oneMinuteAgo = Math.floor(Date.now() / 1000) - 60;
    const expired = jwt.sign(
      { role: 'USER', exp: oneMinuteAgo },
      process.env.JWT_SECRET as string,
      { subject: 'some-user-id' },
    );

    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid or expired token');
  });
});
