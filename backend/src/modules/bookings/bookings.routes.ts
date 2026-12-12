import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { cancelBooking, listMyBookings } from './bookings.controller';

export const bookingsRouter = Router();

bookingsRouter.use(requireAuth);

bookingsRouter.get('/me', listMyBookings);
bookingsRouter.post('/:id/cancel', cancelBooking);
