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

/** PUT /api/events/:id (admin only) */
export async function updateEvent(req: Request<{ id: string }>, res: Response): Promise<void> {
  const event = await eventsService.updateEvent(req.params.id, req.body);
  res.status(200).json({ event });
}

/** DELETE /api/events/:id (admin only) */
export async function deleteEvent(req: Request<{ id: string }>, res: Response): Promise<void> {
  await eventsService.deleteEvent(req.params.id);
  res.status(204).send();
}

/** POST /api/events/:id/add-seats (admin only) */
export async function addSeats(req: Request<{ id: string }>, res: Response): Promise<void> {
  const event = await eventsService.addSeats(req.params.id, req.body.seats);
  res.status(200).json({ event });
}

/** GET /api/events/:id */
export async function getEvent(req: Request<{ id: string }>, res: Response): Promise<void> {
  const event = await eventsService.getEvent(req.params.id);
  res.status(200).json({ event });
}

/** GET /api/events/smart-search?q=comedy in london under $50 */
export async function smartSearch(_req: Request, res: Response): Promise<void> {
  const { q } = res.locals.query as { q: string };
  res.status(200).json(await eventsService.smartSearch(q));
}
