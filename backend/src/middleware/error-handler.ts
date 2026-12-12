import { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/errors';

/**
 * Sends every error as { message } with the right status code.
 * Unexpected errors become a generic 500 so internals never leak to clients.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }

  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
}
