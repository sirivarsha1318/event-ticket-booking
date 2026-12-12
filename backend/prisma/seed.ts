/**
 * Seeds the development database with an admin, a demo user and sample events.
 * Safe to run repeatedly (upserts by email and event code).
 * Run: npm run db:seed
 */
import 'dotenv/config';
import { prisma } from '../src/lib/prisma';
import { hashPassword } from '../src/modules/auth/password';

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@queue.dev';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345';
const USER_EMAIL = 'demo@queue.dev';
const USER_PASSWORD = 'Demo@12345';

const days = (n: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  d.setUTCHours(20, 0, 0, 0);
  return d;
};

// Fictional artists, events and venues only (public repo: no real people).
// Events use free Unsplash concert photos (Unsplash License; stages and crowds, no identifiable artists).
const unsplash = (id: string) => `https://images.unsplash.com/${id}?w=1600&auto=format&fit=crop&q=70`;
const events = [
  { code: 'QE-0001', imageUrl: unsplash('photo-1778694277291-8369c5afb8aa'), name: 'Nova Rae', subtitle: 'Afterglow World Tour', category: 'CONCERT', startsAt: days(20), price: 89, seatsAvailable: 240, venue: 'Starlight Arena', city: 'Los Angeles', featured: true, description: 'A stadium show with a full live band, special guests and a three-hour set.' },
  { code: 'QE-0002', imageUrl: unsplash('photo-1470229722913-7c0e2dbbafd3'), name: 'The Velvet Static', subtitle: 'Midnight Signals Tour', category: 'CONCERT', startsAt: days(26), price: 100, seatsAvailable: 180, venue: 'Harbor Square Garden', city: 'New York', featured: true, description: 'Synth-rock with a light show to match.' },
  { code: 'QE-0003', imageUrl: unsplash('photo-1514525253161-7a46d19cd819'), name: 'Aria Lumen', subtitle: 'Golden Hour Tour', category: 'CONCERT', startsAt: days(34), price: 75, seatsAvailable: 320, venue: 'Palm Forum', city: 'Los Angeles', featured: true, description: 'An intimate arena show.' },
  { code: 'QE-0004', imageUrl: unsplash('photo-1563841930606-67e2bce48b78'), name: 'Kai Monroe', subtitle: 'Wanderlight Tour', category: 'CONCERT', startsAt: days(40), price: 49, seatsAvailable: 0, venue: 'Riverside Dome', city: 'London', featured: true, description: 'Sold out: check back for more seats.' },
  { code: 'QE-0005', imageUrl: unsplash('photo-1778694277291-8369c5afb8aa'), name: 'Laugh Lab Live', subtitle: 'Stand-up night', category: 'COMEDY', startsAt: days(9), price: 35, seatsAvailable: 12, venue: 'The Punchline Room', city: 'Los Angeles', featured: false, description: 'Five comics, one mic. Almost sold out.' },
  { code: 'QE-0006', imageUrl: unsplash('photo-1470229722913-7c0e2dbbafd3'), name: 'Future Stack Summit', subtitle: 'Two-day conference', category: 'CONFERENCE', startsAt: days(50), price: 199, seatsAvailable: 500, venue: 'Bayview Convention Center', city: 'San Francisco', featured: false, description: 'Talks and workshops on AI and the web.' },
  { code: 'QE-0007', imageUrl: unsplash('photo-1514525253161-7a46d19cd819'), name: 'Solstice Sound Festival', subtitle: 'Three stages, two days', category: 'FESTIVAL', startsAt: days(60), price: 120, seatsAvailable: 1000, venue: 'Meadow Park', city: 'London', featured: false, description: 'Open-air festival with 30+ artists.' },
  { code: 'QE-0008', imageUrl: unsplash('photo-1563841930606-67e2bce48b78'), name: 'Harbor City Derby', subtitle: 'Season opener', category: 'SPORTS', startsAt: days(14), price: 60, seatsAvailable: 400, venue: 'Northgate Stadium', city: 'London', featured: false, description: 'The rivalry returns.' },
  { code: 'QE-0009', imageUrl: unsplash('photo-1778694277291-8369c5afb8aa'), name: 'Hamlet Reimagined', subtitle: 'Lantern Theatre Company', category: 'THEATRE', startsAt: days(18), price: 45, seatsAvailable: 90, venue: 'Lantern Theatre', city: 'London', featured: false, description: 'A new staging of the classic.' },
  { code: 'QE-0010', imageUrl: unsplash('photo-1470229722913-7c0e2dbbafd3'), name: 'Echo Park Sessions', subtitle: 'Acoustic night', category: 'CONCERT', startsAt: days(-5), price: 30, seatsAvailable: 40, venue: 'Echo Hall', city: 'Los Angeles', featured: false, description: 'This event has already happened.' },
] as const;

async function main() {
  await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { role: 'ADMIN' },
    create: { name: 'Queue Admin', email: ADMIN_EMAIL, passwordHash: await hashPassword(ADMIN_PASSWORD), role: 'ADMIN' },
  });
  await prisma.user.upsert({
    where: { email: USER_EMAIL },
    update: {},
    create: { name: 'Demo User', email: USER_EMAIL, passwordHash: await hashPassword(USER_PASSWORD) },
  });

  for (const event of events) {
    await prisma.event.upsert({ where: { code: event.code }, update: { ...event }, create: { ...event } });
  }

  // Sample bookings so "My tickets" has an upcoming, a cancelled and a past booking.
  const demo = await prisma.user.findUniqueOrThrow({ where: { email: USER_EMAIL } });
  if ((await prisma.booking.count({ where: { userId: demo.id } })) === 0) {
    const byCode = async (code: string) => prisma.event.findUniqueOrThrow({ where: { code } });
    const nova = await byCode('QE-0001');
    const derby = await byCode('QE-0008');
    const past = await byCode('QE-0010');
    await prisma.booking.createMany({
      data: [
        { userId: demo.id, eventId: nova.id, tickets: 2, totalPrice: nova.price.mul(2), status: 'CONFIRMED' },
        { userId: demo.id, eventId: derby.id, tickets: 1, totalPrice: derby.price, status: 'CANCELLED' },
        { userId: demo.id, eventId: past.id, tickets: 2, totalPrice: past.price.mul(2), status: 'CONFIRMED', bookedAt: days(-20) },
      ],
    });
    await prisma.event.update({ where: { id: nova.id }, data: { seatsAvailable: { decrement: 2 } } });
  }

  console.log(`Seeded admin (${ADMIN_EMAIL}), demo user (${USER_EMAIL}), ${events.length} events and sample bookings.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
