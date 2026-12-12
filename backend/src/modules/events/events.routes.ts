import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/auth';
import { createEvent, listEvents } from './events.controller';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.get('/', listEvents);
eventsRouter.post('/', requireAdmin, createEvent);
