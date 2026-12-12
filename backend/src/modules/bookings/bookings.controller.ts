import { Request, Response } from 'express';
import * as bookingsService from './bookings.service';

/** POST /api/events/:id/book */
export async function bookTickets(req: Request<{ id: string }>, res: Response): Promise<void> {
  const booking = await bookingsService.bookTickets(req.user!.id, req.params.id, req.body.tickets);
  res.status(201).json({ booking });
}

/** GET /api/bookings/me */
export async function listMyBookings(req: Request, res: Response): Promise<void> {
  const bookings = await bookingsService.listMyBookings(req.user!.id);
  res.status(200).json({ bookings });
}

/** POST /api/bookings/:id/cancel */
export async function cancelBooking(req: Request<{ id: string }>, res: Response): Promise<void> {
  const booking = await bookingsService.cancelBooking(req.user!.id, req.params.id);
  res.status(200).json({ booking });
}
