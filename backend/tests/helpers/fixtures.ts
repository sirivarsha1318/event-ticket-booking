/** A date safely in the future, so events are always "upcoming" in tests. */
export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

/** A complete, valid request body for POST /api/events. */
export function validEventInput() {
  return {
    code: 'EVT-001',
    name: 'The Weeknd',
    subtitle: 'After Hours til Dawn Tour',
    category: 'CONCERT',
    startsAt: daysFromNow(30).toISOString(),
    price: 89,
    seatsAvailable: 240,
    venue: 'SoFi Stadium',
    city: 'Los Angeles',
    imageUrl: 'https://example.com/weeknd.jpg',
    description: 'A stadium show with a full live band.',
    featured: true,
  };
}
