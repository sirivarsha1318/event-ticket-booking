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

const events = [
  { code: 'QE-0001', name: 'The Weeknd', subtitle: 'After Hours til Dawn Tour', category: 'CONCERT', startsAt: days(20), price: 89, seatsAvailable: 240, venue: 'SoFi Stadium', city: 'Los Angeles', featured: true, description: 'A stadium show with a full live band, special guests and a three-hour set.' },
  { code: 'QE-0002', name: 'Taylor Swift', subtitle: 'The Eras Tour', category: 'CONCERT', startsAt: days(26), price: 100, seatsAvailable: 180, venue: 'Madison Square Garden', city: 'New York', featured: false, description: 'Every era, one night.' },
  { code: 'QE-0003', name: 'Ariana Grande', subtitle: 'Eternal Sunshine Tour', category: 'CONCERT', startsAt: days(34), price: 75, seatsAvailable: 320, venue: 'Kia Forum', city: 'Los Angeles', featured: false, description: 'An intimate arena show.' },
  { code: 'QE-0004', name: 'Shawn Mendes', subtitle: 'Wonder World Tour', category: 'CONCERT', startsAt: days(40), price: 49, seatsAvailable: 0, venue: 'O2 Arena', city: 'London', featured: false, description: 'Sold out: check back for more seats.' },
  { code: 'QE-0005', name: 'Laugh Factory Live', subtitle: 'Stand-up night', category: 'COMEDY', startsAt: days(9), price: 35, seatsAvailable: 150, venue: 'The Comedy Store', city: 'Los Angeles', featured: false, description: 'Five comics, one mic.' },
  { code: 'QE-0006', name: 'Tech Summit 2027', subtitle: 'Two-day conference', category: 'CONFERENCE', startsAt: days(50), price: 199, seatsAvailable: 500, venue: 'Moscone Center', city: 'San Francisco', featured: false, description: 'Talks and workshops on AI and the web.' },
  { code: 'QE-0007', name: 'Summer Sound Festival', subtitle: 'Three stages, two days', category: 'FESTIVAL', startsAt: days(60), price: 120, seatsAvailable: 1000, venue: 'Hyde Park', city: 'London', featured: false, description: 'Open-air festival with 30+ artists.' },
  { code: 'QE-0008', name: 'City Derby', subtitle: 'Season opener', category: 'SPORTS', startsAt: days(14), price: 60, seatsAvailable: 400, venue: 'Wembley Stadium', city: 'London', featured: false, description: 'The rivalry returns.' },
  { code: 'QE-0009', name: 'Hamlet', subtitle: 'National Theatre', category: 'THEATRE', startsAt: days(18), price: 45, seatsAvailable: 90, venue: 'Lyttelton Theatre', city: 'London', featured: false, description: 'A new staging of the classic.' },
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

  console.log(`Seeded admin (${ADMIN_EMAIL}), demo user (${USER_EMAIL}) and ${events.length} events.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
