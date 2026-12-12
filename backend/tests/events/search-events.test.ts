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

  describe('price bounds (minPrice / maxPrice)', () => {
    it('includes events priced exactly at minPrice and maxPrice and excludes those outside', async () => {
      await insertEvent({ price: 49.99, startsAt: daysFromNow(1) });
      const atMin = await insertEvent({ price: 50, startsAt: daysFromNow(2) });
      const atMax = await insertEvent({ price: 100, startsAt: daysFromNow(3) });
      await insertEvent({ price: 100.01, startsAt: daysFromNow(4) });

      const res = await search({ minPrice: '50', maxPrice: '100' });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([atMin.id, atMax.id]);
    });

    it('applies minPrice on its own', async () => {
      await insertEvent({ price: 49.99, startsAt: daysFromNow(1) });
      const atMin = await insertEvent({ price: 50, startsAt: daysFromNow(2) });
      const expensive = await insertEvent({ price: 1900, startsAt: daysFromNow(3) });

      const res = await search({ minPrice: '50' });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([atMin.id, expensive.id]);
    });

    it('applies maxPrice on its own', async () => {
      const free = await insertEvent({ price: 0, startsAt: daysFromNow(1) });
      const atMax = await insertEvent({ price: 100, startsAt: daysFromNow(2) });
      await insertEvent({ price: 100.01, startsAt: daysFromNow(3) });

      const res = await search({ maxPrice: '100' });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([free.id, atMax.id]);
    });

    it('treats minPrice=0 as a real bound that includes free events', async () => {
      const free = await insertEvent({ price: 0, startsAt: daysFromNow(1) });
      const paid = await insertEvent({ price: 25, startsAt: daysFromNow(2) });
      await insertEvent({ price: 30, startsAt: daysFromNow(3) });

      const res = await search({ minPrice: '0', maxPrice: '25' });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([free.id, paid.id]);
    });
  });

  describe('combined filters', () => {
    it('returns only the event that matches every filter at once', async () => {
      const match = {
        name: 'Summer Concert',
        venue: 'Madison Square Garden',
        city: 'New York',
        category: 'CONCERT' as const,
        startsAt: new Date('2030-03-15T20:00:00.000Z'),
        price: 75,
      };
      const fullMatch = await insertEvent({ ...match, code: 'MATCH' });

      // Each fixture breaks exactly one filter.
      await insertEvent({ ...match, code: 'NO-TEXT', venue: 'Barclays Center' });
      await insertEvent({ ...match, code: 'WRONG-CITY', city: 'Boston' });
      await insertEvent({ ...match, code: 'WRONG-CATEGORY', category: 'COMEDY' });
      await insertEvent({ ...match, code: 'TOO-EARLY', startsAt: new Date('2030-03-09T20:00:00.000Z') });
      await insertEvent({ ...match, code: 'TOO-LATE', startsAt: new Date('2030-03-21T20:00:00.000Z') });
      await insertEvent({ ...match, code: 'TOO-CHEAP', price: 49.99 });
      await insertEvent({ ...match, code: 'TOO-EXPENSIVE', price: 100.01 });

      const res = await search({
        q: 'garden',
        city: 'new york',
        category: 'CONCERT',
        from: '2030-03-10',
        to: '2030-03-20',
        minPrice: '50',
        maxPrice: '100',
      });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([fullMatch.id]);
    });
  });

  describe('upcoming only', () => {
    it('excludes matching events that started before or exactly at now, even inside the date range', async () => {
      await insertEvent({ code: 'STARTED', name: 'Garden Gig', startsAt: new Date(NOW.getTime() - 1) });
      await insertEvent({ code: 'STARTS-NOW', name: 'Garden Gig', startsAt: NOW });
      const future = await insertEvent({ code: 'FUTURE', name: 'Garden Gig', startsAt: new Date(NOW.getTime() + 1) });

      const res = await search({ q: 'garden', from: '2029-12-01', to: '2030-01-31' });

      expect(res.status).toBe(200);
      expect(ids(res.body.events)).toEqual([future.id]);
    });

    it('keeps a matching future sold-out event visible', async () => {
      const soldOut = await insertEvent({ name: 'Garden Gig', seatsAvailable: 0, startsAt: daysFromNow(5) });

      const res = await search({ q: 'garden' });

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0]).toMatchObject({ id: soldOut.id, seatsAvailable: 0 });
    });
  });

  describe('invalid parameters', () => {
    it.each([
      [{ category: 'OPERA' }, 'Category must be one of: CONCERT, CONFERENCE, FESTIVAL, COMEDY, SPORTS, THEATRE'],
      [{ sort: 'popularity' }, 'Sort must be one of: date, price'],
      [{ from: 'not-a-date' }, 'From date must be a valid date'],
      [{ to: '2030-13-01' }, 'To date must be a valid date'],
      [{ from: '2030-03-20', to: '2030-03-10' }, 'From date cannot be after To date'],
      [{ minPrice: 'abc' }, 'Min price must be a number'],
      [{ maxPrice: 'abc' }, 'Max price must be a number'],
      [{ minPrice: '-1' }, 'Min price cannot be negative'],
      [{ maxPrice: '-5' }, 'Max price cannot be negative'],
      [{ minPrice: '100', maxPrice: '50' }, 'Min price cannot be greater than max price'],
    ])('returns 400 for %p', async (query, message) => {
      const res = await search(query as Record<string, string>);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe(message);
    });
  });

  describe('sorting', () => {
    // Price order and date order deliberately differ.
    async function seed() {
      const a = await insertEvent({ code: 'A', price: 100, startsAt: daysFromNow(1) });
      const c = await insertEvent({ code: 'C', price: 20, startsAt: daysFromNow(2) });
      const b = await insertEvent({ code: 'B', price: 20, startsAt: daysFromNow(3) });
      const d = await insertEvent({ code: 'D', price: 50, startsAt: daysFromNow(4) });
      return { a, b, c, d };
    }

    it('sorts soonest first when sort is omitted', async () => {
      const { a, b, c, d } = await seed();
      const res = await search({});
      expect(ids(res.body.events)).toEqual([a.id, c.id, b.id, d.id]);
    });

    it('sorts soonest first for sort=date', async () => {
      const { a, b, c, d } = await seed();
      const res = await search({ sort: 'date' });
      expect(ids(res.body.events)).toEqual([a.id, c.id, b.id, d.id]);
    });

    it('sorts cheapest first for sort=price, breaking ties by start time', async () => {
      const { a, b, c, d } = await seed();
      const res = await search({ sort: 'price' });
      expect(ids(res.body.events)).toEqual([c.id, b.id, d.id, a.id]);
    });
  });

  describe('response contract', () => {
    it('returns 200 with { events: [] } when nothing matches', async () => {
      await insertEvent({ name: 'The Weeknd', startsAt: daysFromNow(1) });

      const res = await search({ q: 'no-such-event' });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ events: [] });
    });

    it('returns the same upcoming results as GET /api/events when no filters are given', async () => {
      await insertEvent({ startsAt: daysFromNow(2), price: 49.5 });
      await insertEvent({ startsAt: daysFromNow(1), seatsAvailable: 0 });
      await insertEvent({ startsAt: daysFromNow(-1) });

      const searched = await search({});
      const listed = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

      expect(searched.status).toBe(200);
      expect(searched.body).toEqual(listed.body);
      expect(searched.body.events).toHaveLength(2);
    });
  });
});
