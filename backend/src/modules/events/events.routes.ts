import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { listEvents } from './events.controller';

export const eventsRouter = Router();

eventsRouter.use(requireAuth);

eventsRouter.get('/', listEvents);
