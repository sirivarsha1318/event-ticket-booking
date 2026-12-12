import { z } from 'zod';
import { requiredText } from '../../lib/validation';
import { parseDateBound } from '../../lib/dates';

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

/** Rules for PUT /api/events/:id: same rules, but every field is optional. */
export const updateEventSchema = createEventSchema.partial();

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

/** Rules for POST /api/events/:id/add-seats. */
export const addSeatsSchema = z.object({
  seats: requiredNumber('Seats')
    .int('Seats must be a whole number')
    .min(1, 'Seats must be at least 1'),
});

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;

// ---------- GET /api/events/search ----------

/** Query-string values arrive as text; treat empty values as "not given". */
const blankToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const optionalParam = <T extends z.ZodType>(schema: T) =>
  z.preprocess(blankToUndefined, schema.optional());

const textParam = optionalParam(z.string().trim());

const dateParam = (label: string, edge: 'start' | 'end') =>
  optionalParam(
    z
      .string()
      .trim()
      .refine(isValidDate, `${label} must be a valid date`)
      .transform((value) => parseDateBound(value, edge)),
  );

const priceParam = (label: string) =>
  optionalParam(
    z
      .string()
      .trim()
      .refine((value) => !Number.isNaN(Number(value)), `${label} must be a number`)
      .transform(Number)
      .pipe(z.number().min(0, `${label} cannot be negative`)),
  );

export const SEARCH_SORTS = ['date', 'price'] as const;

/** Validates and converts the search query string into typed filters. */
export const searchEventsQuerySchema = z
  .object({
    q: textParam,
    city: textParam,
    category: optionalParam(
      z.enum(EVENT_CATEGORIES, {
        error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
      }),
    ),
    from: dateParam('From date', 'start'),
    to: dateParam('To date', 'end'),
    minPrice: priceParam('Min price'),
    maxPrice: priceParam('Max price'),
    sort: optionalParam(
      z.enum(SEARCH_SORTS, { error: `Sort must be one of: ${SEARCH_SORTS.join(', ')}` }),
    ),
  })
  .refine((f) => !(f.from && f.to) || f.from <= f.to, {
    message: 'From date cannot be after To date',
  })
  .refine(
    (f) => f.minPrice === undefined || f.maxPrice === undefined || f.minPrice <= f.maxPrice,
    { message: 'Min price cannot be greater than max price' },
  );

export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
