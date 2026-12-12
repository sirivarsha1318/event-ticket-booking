import { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../lib/errors';
import { verifyToken } from '../lib/jwt';

/**
 * Requires a valid "Bearer <token>" Authorization header and attaches
 * the signed-in user to req.user.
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
    const payload = verifyToken(token);
    req.user = { id: payload.sub, role: payload.role };
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }

  next();
}

/** Must run after requireAuth. Only admins may continue; others get 403. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (req.user?.role !== 'ADMIN') {
    throw new ForbiddenError('Admin access required');
  }
  next();
}
