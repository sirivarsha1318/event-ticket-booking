import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { createEvent, listEvents, searchEvents } from './events.controller';
import { createEventSchema } from './events.schemas';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.get('/', listEvents);
// Must stay above any '/:id' route, or 'search' would be treated as an id.
eventsRouter.get('/search', searchEvents);
eventsRouter.post('/', requireAdmin, validateBody(createEventSchema), createEvent);
