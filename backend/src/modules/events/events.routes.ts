import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/auth';
import { validateBody, validateQuery } from '../../middleware/validate';
import {
  addSeats,
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  searchEvents,
  smartSearch,
  updateEvent,
} from './events.controller';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsQuerySchema,
  smartSearchQuerySchema,
  updateEventSchema,
} from './events.schemas';
import { bookTickets } from '../bookings/bookings.controller';
import { bookTicketsSchema } from '../bookings/bookings.schemas';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.get('/', listEvents);
// Must stay above any '/:id' route, or 'search' would be treated as an id.
eventsRouter.get('/search', validateQuery(searchEventsQuerySchema), searchEvents);
eventsRouter.get('/smart-search', validateQuery(smartSearchQuerySchema), smartSearch);
eventsRouter.get('/:id', getEvent);

eventsRouter.post('/', requireAdmin, validateBody(createEventSchema), createEvent);
eventsRouter.put('/:id', requireAdmin, validateBody(updateEventSchema), updateEvent);
eventsRouter.delete('/:id', requireAdmin, deleteEvent);
eventsRouter.post('/:id/add-seats', requireAdmin, validateBody(addSeatsSchema), addSeats);

// Any signed-in user (including admins) can book.
eventsRouter.post('/:id/book', validateBody(bookTicketsSchema), bookTickets);
