import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/auth';
import { validateBody, validateQuery } from '../../middleware/validate';
import {
  addSeats,
  createEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  updateEvent,
} from './events.controller';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from './events.schemas';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.get('/', listEvents);
// Must stay above any '/:id' route, or 'search' would be treated as an id.
eventsRouter.get('/search', validateQuery(searchEventsQuerySchema), searchEvents);

eventsRouter.post('/', requireAdmin, validateBody(createEventSchema), createEvent);
eventsRouter.put('/:id', requireAdmin, validateBody(updateEventSchema), updateEvent);
eventsRouter.delete('/:id', requireAdmin, deleteEvent);
eventsRouter.post('/:id/add-seats', requireAdmin, validateBody(addSeatsSchema), addSeats);
