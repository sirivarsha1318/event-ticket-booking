import { z } from 'zod';
import { requiredNumber } from '../../lib/validation';

/** Rules for POST /api/events/:id/book. */
export const bookTicketsSchema = z.object({
  tickets: requiredNumber('Tickets')
    .int('Tickets must be a whole number')
    .min(1, 'Tickets must be at least 1'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
