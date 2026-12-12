import { describe, expect, it } from 'vitest';
import { bookingBlockReason, canCancel } from './rules';
import type { Booking, EventItem } from './types';

const NOW = new Date('2030-01-01T12:00:00.000Z');
const at = (ms: number) => new Date(NOW.getTime() + ms).toISOString();

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'e1', code: 'QE-1', name: 'Show', subtitle: null, category: 'CONCERT', startsAt: at(60_000), price: 50,
  seatsAvailable: 10, venue: 'Venue', city: 'City', imageUrl: null, description: null, featured: false,
  createdAt: at(0), updatedAt: at(0), ...overrides,
});

describe('bookingBlockReason (drives the disabled Book button)', () => {
  it('allows booking an upcoming event with seats', () => {
    expect(bookingBlockReason(event(), NOW)).toBeNull();
  });

  it('blocks a sold-out event', () => {
    expect(bookingBlockReason(event({ seatsAvailable: 0 }), NOW)).toBe('Sold out');
  });

  it('blocks an event that starts exactly now or has started, matching the backend rule', () => {
    expect(bookingBlockReason(event({ startsAt: at(0) }), NOW)).toBe('Event ended');
    expect(bookingBlockReason(event({ startsAt: at(-1) }), NOW)).toBe('Event ended');
    expect(bookingBlockReason(event({ startsAt: at(1) }), NOW)).toBeNull();
  });

  it('reports "Event ended" for a past event even when it is also sold out', () => {
    expect(bookingBlockReason(event({ startsAt: at(-1), seatsAvailable: 0 }), NOW)).toBe('Event ended');
  });
});

describe('canCancel (drives the Cancel button on My tickets)', () => {
  const booking = (status: Booking['status'], startsAt: string): Booking => ({
    id: 'b1', userId: 'u1', eventId: 'e1', tickets: 2, totalPrice: 100, status, bookedAt: at(-1000), event: event({ startsAt }),
  });

  it('allows cancelling a confirmed booking before the event', () => {
    expect(canCancel(booking('CONFIRMED', at(1)), NOW)).toBe(true);
  });

  it('hides Cancel for cancelled bookings and once the event has started', () => {
    expect(canCancel(booking('CANCELLED', at(60_000)), NOW)).toBe(false);
    expect(canCancel(booking('CONFIRMED', at(0)), NOW)).toBe(false);
  });
});
