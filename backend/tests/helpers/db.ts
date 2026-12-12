import { prisma } from '../../src/lib/prisma';

/** Deletes all rows so each test starts from an empty database. */
export async function resetDatabase(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}
