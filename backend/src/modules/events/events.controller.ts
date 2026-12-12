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

/** Reads a single string query parameter, ignoring arrays and other shapes. */
function queryString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/**
 * GET /api/events/search
 * Query parameters are not validated yet; the invalid-parameter tests add that.
 */
export async function searchEvents(req: Request, res: Response): Promise<void> {
  const events = await eventsService.searchEvents({
    q: queryString(req.query.q),
    city: queryString(req.query.city),
    category: queryString(req.query.category) as eventsService.SearchEventsFilters['category'],
  });
  res.status(200).json({ events });
}
