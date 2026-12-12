import { Request, Response } from 'express';
import * as eventsService from './events.service';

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

/** GET /api/events/search */
export async function searchEvents(req: Request, res: Response): Promise<void> {
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const events = await eventsService.searchEvents({ q });
  res.status(200).json({ events });
}
