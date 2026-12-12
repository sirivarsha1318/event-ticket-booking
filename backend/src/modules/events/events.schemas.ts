import { z } from 'zod';
import { requiredText } from '../../lib/validation';

export const EVENT_CATEGORIES = [
  'CONCERT',
  'CONFERENCE',
  'FESTIVAL',
  'COMEDY',
  'SPORTS',
  'THEATRE',
] as const;

/**
 * Rules for POST /api/events.
 * Unknown fields (e.g. id, createdAt) are stripped, so clients cannot set them.
 */
export const createEventSchema = z.object({
  code: requiredText('Event code'),
  name: requiredText('Name'),
  subtitle: z.string().trim().nullish(),
  category: z.enum(EVENT_CATEGORIES, {
    error: (issue) => (issue.input === undefined ? 'Category is required' : 'Invalid category'),
  }),
  startsAt: requiredText('Start date and time'),
  price: z.number({ error: 'Price is required' }),
  seatsAvailable: z.number({ error: 'Seats available is required' }),
  venue: requiredText('Venue'),
  city: requiredText('City'),
  imageUrl: z.string().trim().nullish(),
  description: z.string().trim().nullish(),
  featured: z.boolean().optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
