import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { ValidationError } from '../lib/errors';

/**
 * Validates req.body against a zod schema.
 * On success, replaces req.body with the cleaned (e.g. trimmed) data.
 * On failure, responds 400 with the first problem found.
 */
export function validateBody(schema: z.ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      throw new ValidationError(result.error.issues[0].message);
    }
    req.body = result.data;
    next();
  };
}

/**
 * Validates req.query against a zod schema.
 * Express 5 makes req.query read-only, so the cleaned values are
 * stored in res.locals.query for the controller.
 */
export function validateQuery(schema: z.ZodType) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      throw new ValidationError(result.error.issues[0].message);
    }
    res.locals.query = result.data;
    next();
  };
}
