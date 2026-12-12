import { Request, Response } from 'express';

/**
 * GET /api/events
 * PLACEHOLDER: returns an empty list until the "list upcoming events"
 * tests define the real behaviour.
 */
export async function listEvents(_req: Request, res: Response): Promise<void> {
  res.status(200).json({ events: [] });
}
