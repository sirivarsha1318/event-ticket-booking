import { Request, Response } from 'express';
import * as eventsService from './events.service';

/**
 * GET /api/events
 * PLACEHOLDER: returns an empty list until the "list upcoming events"
 * tests define the real behaviour.
 */
export async function listEvents(_req: Request, res: Response): Promise<void> {
  res.status(200).json({ events: [] });
}

/** POST /api/events (admin only) */
export async function createEvent(req: Request, res: Response): Promise<void> {
  const event = await eventsService.createEvent(req.body);
  res.status(201).json({ event });
}
