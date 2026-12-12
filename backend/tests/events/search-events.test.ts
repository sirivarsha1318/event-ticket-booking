import request from 'supertest';
import { createApp } from '../../src/app';
import { clock } from '../../src/lib/clock';
import { prisma } from '../../src/lib/prisma';
import { resetDatabase } from '../helpers/db';
import { createUserWithToken } from '../helpers/auth';
import { insertEvent } from '../helpers/events';

/** Fixed "now" for every test in this file. */
const NOW = new Date('2030-01-01T12:00:00.000Z');
const daysFromNow = (days: number) => new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000);
const ids = (events: { id: string }[]) => events.map((e) => e.id);

describe('GET /api/events/search', () => {
  const app = createApp();
  let token: string;

  beforeEach(async () => {
    await resetDatabase();
    jest.spyOn(clock, 'now').mockReturnValue(NOW);
    ({ token } = await createUserWithToken('USER'));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  /** Calls the search endpoint as a signed-in user with the given query string. */
  const search = (query: Record<string, string>) =>
    request(app).get('/api/events/search').query(query).set('Authorization', `Bearer ${token}`);

  describe('text search (q)', () => {
    it('finds an event by a partial, case-insensitive match on its name', async () => {
      const weeknd = await insertEvent({ name: 'The Weeknd', startsAt: daysFromNow(10) });
      await insertEvent({ name: 'Taylor Swift', startsAt: daysFromNow(12) });

      const res = await search({ q: 'weeknd' });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([weeknd.id]);
    });

    it('matches the term against name, venue and city (OR) and skips events where it appears nowhere', async () => {
      const inName = await insertEvent({ name: 'Garden Party', venue: 'Hall A', city: 'Paris', startsAt: daysFromNow(1) });
      const inVenue = await insertEvent({ name: 'Jazz Night', venue: 'Madison Square GARDEN', city: 'New York', startsAt: daysFromNow(2) });
      const inCity = await insertEvent({ name: 'Rock Fest', venue: 'Arena', city: 'Garden Grove', startsAt: daysFromNow(3) });
      await insertEvent({ name: 'Comedy Hour', venue: 'Club 9', city: 'London', startsAt: daysFromNow(4) });

      const res = await search({ q: 'garden' });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([inName.id, inVenue.id, inCity.id]);
    });
  });

  describe('location and category', () => {
    it('filters by exact city name, ignoring case', async () => {
      const la = await insertEvent({ city: 'Los Angeles', startsAt: daysFromNow(1) });
      await insertEvent({ city: 'East Los Angeles', startsAt: daysFromNow(2) });
      await insertEvent({ city: 'London', startsAt: daysFromNow(3) });

      const res = await search({ city: 'los angeles' });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([la.id]);
    });

    it('filters by one exact category', async () => {
      const comedy = await insertEvent({ category: 'COMEDY', startsAt: daysFromNow(1) });
      await insertEvent({ category: 'CONCERT', startsAt: daysFromNow(2) });
      await insertEvent({ category: 'CONFERENCE', startsAt: daysFromNow(3) });

      const res = await search({ category: 'COMEDY' });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([comedy.id]);
    });
  });

  describe('date bounds (from / to)', () => {
    const FROM = new Date('2030-03-10T18:00:00.000Z');
    const TO = new Date('2030-03-20T18:00:00.000Z');
    const shift = (date: Date, ms: number) => new Date(date.getTime() + ms);

    it('includes events exactly at from and to and excludes those just outside', async () => {
      await insertEvent({ code: 'BEFORE', startsAt: shift(FROM, -1) });
      const atFrom = await insertEvent({ code: 'AT-FROM', startsAt: FROM });
      const atTo = await insertEvent({ code: 'AT-TO', startsAt: TO });
      await insertEvent({ code: 'AFTER', startsAt: shift(TO, 1) });

      const res = await search({ from: FROM.toISOString(), to: TO.toISOString() });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([atFrom.id, atTo.id]);
    });

    it('applies from on its own', async () => {
      await insertEvent({ code: 'BEFORE', startsAt: shift(FROM, -1) });
      const atFrom = await insertEvent({ code: 'AT-FROM', startsAt: FROM });
      const later = await insertEvent({ code: 'LATER', startsAt: shift(TO, 1) });

      const res = await search({ from: FROM.toISOString() });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([atFrom.id, later.id]);
    });

    it('applies to on its own', async () => {
      const earlier = await insertEvent({ code: 'EARLIER', startsAt: shift(FROM, -1) });
      const atTo = await insertEvent({ code: 'AT-TO', startsAt: TO });
      await insertEvent({ code: 'AFTER', startsAt: shift(TO, 1) });

      const res = await search({ to: TO.toISOString() });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([earlier.id, atTo.id]);
    });

    it('treats date-only values as whole UTC days, so to includes the entire selected day', async () => {
      await insertEvent({ code: 'DAY-BEFORE', startsAt: new Date('2030-03-12T23:59:59.999Z') });
      const startOfDay = await insertEvent({ code: 'START', startsAt: new Date('2030-03-13T00:00:00.000Z') });
      const endOfDay = await insertEvent({ code: 'END', startsAt: new Date('2030-03-13T23:59:59.999Z') });
      await insertEvent({ code: 'DAY-AFTER', startsAt: new Date('2030-03-14T00:00:00.000Z') });

      const res = await search({ from: '2030-03-13', to: '2030-03-13' });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([startOfDay.id, endOfDay.id]);
    });
  });
});
