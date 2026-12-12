import { prisma } from '../../lib/prisma';
import { clock } from '../../lib/clock';
import { ConflictError } from '../../lib/errors';
import { isUniqueConstraintError } from '../../lib/prisma-errors';
import type { Event } from '../../generated/prisma/client';
import type { CreateEventInput } from './events.schemas';

/** An event as sent to clients: price as a plain number instead of a Decimal. */
export type EventResponse = Omit<Event, 'price'> & { price: number };

/** Converts a database event into the shape the API returns. */
export function toEventResponse(event: Event): EventResponse {
  return { ...event, price: event.price.toNumber() };
}

const DUPLICATE_CODE_MESSAGE = 'An event with this code already exists';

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
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
  });

  return events.map(toEventResponse);
}

export interface SearchEventsFilters {
  q?: string;
}

/** Searches upcoming events. q is a partial, case-insensitive match on the name. */
export async function searchEvents(filters: SearchEventsFilters): Promise<EventResponse[]> {
  const events = await prisma.event.findMany({
    where: {
      startsAt: { gt: clock.now() },
      ...(filters.q ? { name: { contains: filters.q, mode: 'insensitive' as const } } : {}),
    },
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
  });

  return events.map(toEventResponse);
}
