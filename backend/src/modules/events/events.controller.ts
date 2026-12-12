import { Request, Response } from 'express';
import { parseDateBound } from '../../lib/dates';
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

function optionalDate(value: string | undefined, edge: 'start' | 'end'): Date | undefined {
  return value ? parseDateBound(value, edge) : undefined;
}

function optionalNumber(value: string | undefined): number | undefined {
  return value === undefined || value === '' ? undefined : Number(value);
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
    from: optionalDate(queryString(req.query.from), 'start'),
    to: optionalDate(queryString(req.query.to), 'end'),
    minPrice: optionalNumber(queryString(req.query.minPrice)),
    maxPrice: optionalNumber(queryString(req.query.maxPrice)),
  });
  res.status(200).json({ events });
}
