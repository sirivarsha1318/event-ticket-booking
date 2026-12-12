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

/** A number field with separate messages for "missing" and "not a number". */
const requiredNumber = (label: string) =>
  z.number({
    error: (issue) =>
      issue.input === undefined ? `${label} is required` : `${label} must be a number`,
  });

/** Allows prices like 49.99 but not 10.555 (tolerates floating-point noise). */
const hasAtMostTwoDecimals = (value: number) =>
  Math.abs(Math.round(value * 100) - value * 100) < 1e-6;

const isValidDate = (value: string) => !Number.isNaN(Date.parse(value));

/**
 * Rules for POST /api/events.
 * Unknown fields (e.g. id, createdAt) are stripped, so clients cannot set them.
 */
export const createEventSchema = z.object({
  code: requiredText('Event code'),
  name: requiredText('Name'),
  subtitle: z.string().trim().nullish(),
  category: z.enum(EVENT_CATEGORIES, {
    error: (issue) =>
      issue.input === undefined
        ? 'Category is required'
        : `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
  }),
  startsAt: requiredText('Start date and time').refine(
    isValidDate,
    'Start date and time must be a valid date',
  ),
  price: requiredNumber('Price')
    .min(0, 'Price cannot be negative')
    .refine(hasAtMostTwoDecimals, 'Price can have at most 2 decimal places'),
  seatsAvailable: requiredNumber('Seats available')
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative'),
  venue: requiredText('Venue'),
  city: requiredText('City'),
  imageUrl: z.string().trim().nullish(),
  description: z.string().trim().nullish(),
  featured: z.boolean().optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
