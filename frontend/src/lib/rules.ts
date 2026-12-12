import type { Booking, EventItem } from './types';

/** Mirrors the backend: an event has started once startsAt <= now. */
export const hasStarted = (event: Pick<EventItem, 'startsAt'>, now = new Date()) =>
  new Date(event.startsAt).getTime() <= now.getTime();

export const isSoldOut = (event: Pick<EventItem, 'seatsAvailable'>) => event.seatsAvailable === 0;

export const FEW_SEATS_LEFT = 50;

/** Why an event cannot be booked, or null if it can. Drives the disabled Book button. */
export function bookingBlockReason(event: EventItem, now = new Date()): 'Event ended' | 'Sold out' | null {
  if (hasStarted(event, now)) return 'Event ended';
  if (isSoldOut(event)) return 'Sold out';
  return null;
}

/** A booking shows a Cancel button only while it is confirmed and the event has not started. */
export const canCancel = (booking: Booking, now = new Date()) =>
  booking.status === 'CONFIRMED' && !hasStarted(booking.event, now);
