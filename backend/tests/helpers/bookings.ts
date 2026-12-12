import { prisma } from '../../src/lib/prisma';
import type { Prisma } from '../../src/generated/prisma/client';

/** Inserts a booking directly into the database. */
export async function insertBooking(
  data: { userId: string; eventId: string } & Partial<Prisma.BookingUncheckedCreateInput>,
) {
  return prisma.booking.create({
    data: { tickets: 2, totalPrice: 100, status: 'CONFIRMED', ...data },
  });
}
