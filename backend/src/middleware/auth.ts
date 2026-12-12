import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../lib/errors';
import { verifyToken } from '../lib/jwt';

/**
 * Requires a valid "Bearer <token>" Authorization header.
 * Missing header -> 401 "Authentication required".
 * Forged, malformed or expired token -> 401 "Invalid or expired token".
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    throw new UnauthorizedError('Authentication required');
  }

  const token = header.slice('Bearer '.length);

  try {
    verifyToken(token);
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }

  next();
}
