import { Request, Response } from 'express';
import * as eventsService from './events.service';
import type { SearchEventsQuery } from './events.schemas';

/** GET /api/events */
export async function listEvents(_req: Request, res: Response): Promise<void> {
  const events = await eventsService.listUpcomingEvents();
  res.status(200).json({ events });
}

/** POST /api/events (admin only) */
export async function createEvent(req: Request, res: Response): Promise<void> {
  const event = await eventsService.createEvent(req.body);
  res.status(201).json({ event });
}

/** GET /api/events/search (query already validated by validateQuery) */
export async function searchEvents(_req: Request, res: Response): Promise<void> {
  const events = await eventsService.searchEvents(res.locals.query as SearchEventsQuery);
  res.status(200).json({ events });
}
