const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Turns a search date into an exact moment.
 * Full date-times are used as given. Date-only values (YYYY-MM-DD) from the
 * calendar are read in UTC: "start" is 00:00:00.000 and "end" is 23:59:59.999,
 * so an upper bound includes the whole selected day.
 */
export function parseDateBound(value: string, edge: 'start' | 'end'): Date {
  if (DATE_ONLY.test(value)) {
    const time = edge === 'start' ? 'T00:00:00.000Z' : 'T23:59:59.999Z';
    return new Date(`${value}${time}`);
  }
  return new Date(value);
}
