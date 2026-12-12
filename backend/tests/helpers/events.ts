import { prisma } from '../../src/lib/prisma';
import type { Prisma } from '../../src/generated/prisma/client';

let counter = 0;

/** Inserts an event directly into the database, with sensible defaults. */
export async function insertEvent(overrides: Partial<Prisma.EventCreateInput> = {}) {
  counter += 1;
  return prisma.event.create({
    data: {
      code: `TEST-${counter}`,
      name: `Test Event ${counter}`,
      category: 'CONCERT',
      startsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      price: 50,
      seatsAvailable: 100,
      venue: 'Test Venue',
      city: 'Test City',
      ...overrides,
    },
  });
}
