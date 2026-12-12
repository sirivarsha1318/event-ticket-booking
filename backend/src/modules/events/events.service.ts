import { prisma } from '../../lib/prisma';
import { clock } from '../../lib/clock';
import { ConflictError, NotFoundError } from '../../lib/errors';
import { isUniqueConstraintError } from '../../lib/prisma-errors';
import type { Event, Prisma } from '../../generated/prisma/client';
import { searchEventsQuerySchema, type CreateEventInput, type SearchEventsQuery, type UpdateEventInput } from './events.schemas';
import { parseSmartQuery, type SmartFilters } from './smart-search';

/** An event as sent to clients: price as a plain number instead of a Decimal. */
export type EventResponse = Omit<Event, 'price'> & { price: number };

/** Converts a database event into the shape the API returns. */
export function toEventResponse(event: Event): EventResponse {
  return { ...event, price: event.price.toNumber() };
}

const DUPLICATE_CODE_MESSAGE = 'An event with this code already exists';
const NOT_FOUND_MESSAGE = 'Event not found';

/** Event codes are stored trimmed and uppercase, so comparisons ignore case and spaces. */
export function normaliseEventCode(code: string): string {
  return code.trim().toUpperCase();
}

/** Saves a new event and returns it in API shape. */
export async function createEvent(input: CreateEventInput): Promise<EventResponse> {
  const code = normaliseEventCode(input.code);

  const existing = await prisma.event.findUnique({ where: { code } });
  if (existing) {
    throw new ConflictError(DUPLICATE_CODE_MESSAGE);
  }

  try {
    const event = await prisma.event.create({
      data: { ...input, code, startsAt: new Date(input.startsAt) },
    });
    return toEventResponse(event);
  } catch (err) {
    // Two admins creating the same code at the same moment: the database catches it.
    if (isUniqueConstraintError(err)) {
      throw new ConflictError(DUPLICATE_CODE_MESSAGE);
    }
    throw err;
  }
}

/**
 * Events that have not started yet ("upcoming" means startsAt is strictly after now),
 * soonest first. id breaks ties so events at the same time keep a stable order.
 */
export async function listUpcomingEvents(): Promise<EventResponse[]> {
  const events = await prisma.event.findMany({
    where: { startsAt: { gt: clock.now() } },
    orderBy: BY_DATE,
  });

  return events.map(toEventResponse);
}

/** Soonest first; id keeps the order stable for events at the same time. */
const BY_DATE: Prisma.EventOrderByWithRelationInput[] = [{ startsAt: 'asc' }, { id: 'asc' }];
/** Cheapest first; ties broken by start time, then id. */
const BY_PRICE: Prisma.EventOrderByWithRelationInput[] = [{ price: 'asc' }, ...BY_DATE];

/** Partial, case-insensitive match of q against name OR venue OR city. */
function textSearch(q: string): Prisma.EventWhereInput {
  const contains = { contains: q, mode: 'insensitive' as const };
  return { OR: [{ name: contains }, { venue: contains }, { city: contains }] };
}

/** Searches upcoming events. Every filter given must match (AND). */
export async function searchEvents(filters: SearchEventsQuery): Promise<EventResponse[]> {
  const conditions: Prisma.EventWhereInput[] = [{ startsAt: { gt: clock.now() } }];
  if (filters.q) conditions.push(textSearch(filters.q));
  if (filters.city) conditions.push({ city: { equals: filters.city, mode: 'insensitive' } });
  if (filters.category) conditions.push({ category: filters.category });
  if (filters.from) conditions.push({ startsAt: { gte: filters.from } });
  if (filters.to) conditions.push({ startsAt: { lte: filters.to } });
  // Compare with undefined, not truthiness: 0 is a valid price bound.
  if (filters.minPrice !== undefined) conditions.push({ price: { gte: filters.minPrice } });
  if (filters.maxPrice !== undefined) conditions.push({ price: { lte: filters.maxPrice } });

  const events = await prisma.event.findMany({
    where: { AND: conditions },
    orderBy: filters.sort === 'price' ? BY_PRICE : BY_DATE,
  });

  return events.map(toEventResponse);
}

/** Loads an event or throws 404. */
async function findEventOrThrow(id: string): Promise<Event> {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) {
    throw new NotFoundError(NOT_FOUND_MESSAGE);
  }
  return event;
}

/** Updates only the fields given. Changing the code to another event's code is a 409. */
export async function updateEvent(id: string, input: UpdateEventInput): Promise<EventResponse> {
  await findEventOrThrow(id);

  const code = input.code === undefined ? undefined : normaliseEventCode(input.code);
  if (code) {
    const clash = await prisma.event.findFirst({ where: { code, NOT: { id } } });
    if (clash) {
      throw new ConflictError(DUPLICATE_CODE_MESSAGE);
    }
  }

  try {
    const event = await prisma.event.update({
      where: { id },
      data: {
        ...input,
        ...(code !== undefined ? { code } : {}),
        ...(input.startsAt !== undefined ? { startsAt: new Date(input.startsAt) } : {}),
      },
    });
    return toEventResponse(event);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      throw new ConflictError(DUPLICATE_CODE_MESSAGE);
    }
    throw err;
  }
}

/** Deletes an event. Events with any bookings are kept, to preserve booking history. */
export async function deleteEvent(id: string): Promise<void> {
  await findEventOrThrow(id);

  const bookings = await prisma.booking.count({ where: { eventId: id } });
  if (bookings > 0) {
    throw new ConflictError('This event has bookings and cannot be deleted');
  }

  await prisma.event.delete({ where: { id } });
}

/** Adds seats atomically (increment in the database, safe under concurrent requests). */
export async function addSeats(id: string, seats: number): Promise<EventResponse> {
  await findEventOrThrow(id);

  const event = await prisma.event.update({
    where: { id },
    data: { seatsAvailable: { increment: seats } },
  });
  return toEventResponse(event);
}

/** One event by id (past events included). */
export async function getEvent(id: string): Promise<EventResponse> {
  return toEventResponse(await findEventOrThrow(id));
}

/**
 * Plain-English search: understands the sentence, then runs the normal search
 * with those filters (so all search rules, like upcoming-only, still apply).
 */
export async function smartSearch(text: string): Promise<{ interpreted: SmartFilters; events: EventResponse[] }> {
  const interpreted = parseSmartQuery(text, clock.now());
  const asQueryString = Object.fromEntries(Object.entries(interpreted).map(([k, v]) => [k, String(v)]));
  const events = await searchEvents(searchEventsQuerySchema.parse(asQueryString));
  return { interpreted, events };
}
