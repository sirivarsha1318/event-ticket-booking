import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/auth';
import { validateBody, validateQuery } from '../../middleware/validate';
import { createEvent, listEvents, searchEvents } from './events.controller';
import { createEventSchema, searchEventsQuerySchema } from './events.schemas';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.get('/', listEvents);
// Must stay above any '/:id' route, or 'search' would be treated as an id.
eventsRouter.get('/search', validateQuery(searchEventsQuerySchema), searchEvents);
eventsRouter.post('/', requireAdmin, validateBody(createEventSchema), createEvent);
