import { prisma } from '../../lib/prisma';
import type { Event } from '../../generated/prisma/client';

/** Fields an admin supplies when creating an event. */
export interface CreateEventInput {
  code: string;
  name: string;
  subtitle?: string | null;
  category: Event['category'];
  startsAt: string;
  price: number;
  seatsAvailable: number;
  venue: string;
  city: string;
  imageUrl?: string | null;
  description?: string | null;
  featured?: boolean;
}

/** An event as sent to clients: price as a plain number instead of a Decimal. */
export type EventResponse = Omit<Event, 'price'> & { price: number };

/** Converts a database event into the shape the API returns. */
export function toEventResponse(event: Event): EventResponse {
  return { ...event, price: event.price.toNumber() };
}

/** Saves a new event and returns it in API shape. */
export async function createEvent(input: CreateEventInput): Promise<EventResponse> {
  const event = await prisma.event.create({
    data: { ...input, startsAt: new Date(input.startsAt) },
  });

  return toEventResponse(event);
}
