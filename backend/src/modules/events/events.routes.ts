import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { createEvent, listEvents } from './events.controller';
import { createEventSchema } from './events.schemas';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.get('/', listEvents);
eventsRouter.post('/', requireAdmin, validateBody(createEventSchema), createEvent);
