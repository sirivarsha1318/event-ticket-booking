import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../lib/errors';

/**
 * Rejects requests that do not carry a "Bearer <token>" Authorization header.
 * Token verification is added by the next test.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    throw new UnauthorizedError('Authentication required');
  }

  next();
}
