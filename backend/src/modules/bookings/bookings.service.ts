import { prisma } from '../../lib/prisma';
import { clock } from '../../lib/clock';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../lib/errors';
import type { Booking, Event } from '../../generated/prisma/client';
import { EventResponse, toEventResponse } from '../events/events.service';

/** A booking as sent to clients: money as numbers, with its event attached. */
export type BookingResponse = Omit<Booking, 'totalPrice'> & {
  totalPrice: number;
  event: EventResponse;
};

function toBookingResponse(booking: Booking & { event: Event }): BookingResponse {
  const { event, ...rest } = booking;
  return { ...rest, totalPrice: booking.totalPrice.toNumber(), event: toEventResponse(event) };
}

const hasStarted = (event: Event) => event.startsAt.getTime() <= clock.now().getTime();

/**
 * Books tickets for an event.
 * Runs in a transaction; the seat decrement only succeeds if enough seats remain,
 * so two simultaneous requests can never oversell the last seats.
 */
export async function bookTickets(
  userId: string,
  eventId: string,
  tickets: number,
): Promise<BookingResponse> {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundError('Event not found');
    if (hasStarted(event)) throw new ValidationError('This event has already started');
    if (event.seatsAvailable === 0) throw new ValidationError('This event is sold out');
    if (tickets > event.seatsAvailable) {
      throw new ValidationError(`Only ${event.seatsAvailable} seats available`);
    }

    // Conditional, atomic decrement: matches nothing if another booking took the seats first.
    const reserved = await tx.event.updateMany({
      where: { id: eventId, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } },
    });
    if (reserved.count === 0) throw new ValidationError('Not enough seats available');

    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice: event.price.mul(tickets), // price at the time of booking
        bookedAt: clock.now(),
      },
      include: { event: true },
    });
    return toBookingResponse(booking);
  });
}

/** The signed-in user's bookings (confirmed and cancelled), newest first. */
export async function listMyBookings(userId: string): Promise<BookingResponse[]> {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: [{ bookedAt: 'desc' }, { id: 'asc' }],
  });
  return bookings.map(toBookingResponse);
}

/**
 * Cancels a booking: only its owner, only before the event starts, only once.
 * The status change and the seat return happen in one transaction.
 */
export async function cancelBooking(userId: string, bookingId: string): Promise<BookingResponse> {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { event: true } });
    if (!booking) throw new NotFoundError('Booking not found');
    if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
    if (booking.status === 'CANCELLED') throw new ConflictError('This booking is already cancelled');
    if (hasStarted(booking.event)) {
      throw new ValidationError('Bookings cannot be cancelled after the event has started');
    }

    // Only flips CONFIRMED -> CANCELLED, so a double request cannot return seats twice.
    const cancelled = await tx.booking.updateMany({
      where: { id: bookingId, status: 'CONFIRMED' },
      data: { status: 'CANCELLED' },
    });
    if (cancelled.count === 0) throw new ConflictError('This booking is already cancelled');

    await tx.event.update({
      where: { id: booking.eventId },
      data: { seatsAvailable: { increment: booking.tickets } },
    });

    const updated = await tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: { event: true } });
    return toBookingResponse(updated);
  });
}
