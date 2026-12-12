import type { Category } from '../../generated/prisma/client';

/**
 * Filters understood from a plain-English search such as
 * "comedy in london under $50 next week". Dates are whole UTC days (YYYY-MM-DD).
 */
export interface SmartFilters {
  q?: string;
  category?: Category;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  from?: string;
  to?: string;
}

const CATEGORY_WORDS: [RegExp, Category][] = [
  [/\b(?:stand-?up|comedy|comedians?|comic)\b/, 'COMEDY'],
  [/\b(?:conferences?|summits?|talks?|tech|workshops?)\b/, 'CONFERENCE'],
  [/\b(?:festivals?|fests?)\b/, 'FESTIVAL'],
  [/\b(?:theatre|theater|plays?|musicals?)\b/, 'THEATRE'],
  [/\b(?:sports?|matche?s?|games?|derby|football)\b/, 'SPORTS'],
  [/\b(?:concerts?|gigs?|live music|music)\b/, 'CONCERT'],
];

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Words that carry no filter meaning ("show me some events"). */
const FILLER = new Set([
  'a', 'an', 'the', 'and', 'or', 'for', 'to', 'on', 'with', 'of', 'i', 'me', 'my', 'show', 'shows', 'find', 'search',
  'want', 'see', 'looking', 'look', 'some', 'something', 'any', 'all', 'events', 'event', 'tickets', 'ticket',
  'upcoming', 'please', 'cheap', 'good', 'best', 'happening', 'whats', "what's", 'near', 'stuff',
]);

const MONEY = String.raw`\$?(\d+(?:\.\d{1,2})?)`;

const DAY_MS = 24 * 60 * 60 * 1000;
const startOfUtcDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY_MS);
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const lastDayOfMonth = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0));

export function parseSmartQuery(input: string, now: Date): SmartFilters {
  let text = ` ${input.toLowerCase().replace(/[“”"!?]/g, ' ').replace(/,/g, ' ').replace(/\s+/g, ' ').trim()} `;
  const filters: SmartFilters = {};

  /** Finds a phrase, applies it, and removes it so it is not reused (e.g. as a city). */
  const take = (pattern: RegExp, apply: (m: RegExpMatchArray) => void) => {
    const match = text.match(pattern);
    if (match) {
      apply(match);
      text = text.replace(match[0], ' ');
    }
  };

  // ---- Price ----
  take(new RegExp(String.raw`\bbetween ${MONEY} (?:and|-) ${MONEY}\b`), (m) => {
    filters.minPrice = Number(m[1]);
    filters.maxPrice = Number(m[2]);
  });
  take(new RegExp(String.raw`\b(?:under|below|less than|cheaper than|up to|max(?:imum)?|no more than)\s+${MONEY}\b`), (m) => {
    filters.maxPrice = Number(m[1]);
  });
  take(new RegExp(String.raw`\b(?:over|above|more than|at least|min(?:imum)?)\s+${MONEY}\b`), (m) => {
    filters.minPrice = Number(m[1]);
  });
  take(/\bfree\b/, () => {
    filters.maxPrice = 0;
  });

  // ---- Dates (relative to now, whole UTC days) ----
  const today = startOfUtcDay(now);
  const weekday = today.getUTCDay(); // 0 = Sunday
  const setRange = (from: Date, to: Date) => {
    filters.from = ymd(from);
    filters.to = ymd(to);
  };
  take(/\b(?:today|tonight)\b/, () => setRange(today, today));
  take(/\btomorrow\b/, () => setRange(addDays(today, 1), addDays(today, 1)));
  take(/\b(?:this )?weekend\b/, () => {
    if (weekday === 0) return setRange(today, today);
    const saturday = addDays(today, (6 - weekday + 7) % 7);
    setRange(saturday, addDays(saturday, 1));
  });
  take(/\bnext week\b/, () => {
    const monday = addDays(today, ((8 - weekday) % 7) || 7);
    setRange(monday, addDays(monday, 6));
  });
  take(/\bthis week\b/, () => setRange(today, addDays(today, (7 - weekday) % 7)));
  take(/\bnext month\b/, () => {
    const year = today.getUTCFullYear() + (today.getUTCMonth() === 11 ? 1 : 0);
    const month = (today.getUTCMonth() + 1) % 12;
    setRange(new Date(Date.UTC(year, month, 1)), lastDayOfMonth(year, month));
  });
  take(/\bthis month\b/, () => setRange(today, lastDayOfMonth(today.getUTCFullYear(), today.getUTCMonth())));
  take(/\b(?:in |during )?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/, (m) => {
    const month = MONTHS.indexOf(m[1].slice(0, 3));
    const year = today.getUTCFullYear() + (month < today.getUTCMonth() ? 1 : 0);
    setRange(new Date(Date.UTC(year, month, 1)), lastDayOfMonth(year, month));
  });

  // ---- Category: the first matching group wins; all category words are then removed ----
  const found = CATEGORY_WORDS.find(([pattern]) => pattern.test(text));
  if (found) filters.category = found[1];
  for (const [pattern] of CATEGORY_WORDS) {
    text = text.replace(new RegExp(pattern.source, 'g'), ' ');
  }

  // ---- City: "in <place>" / "at <place>" ----
  take(/\b(?:in|at)\s+([a-z][a-z'.\- ]*[a-z])/, (m) => {
    const words = m[1].trim().split(' ');
    while (words.length && FILLER.has(words[words.length - 1])) words.pop();
    if (words.length && words.join(' ') !== 'me') filters.city = words.join(' ');
  });

  // ---- Whatever is left is a text search (name, venue or city) ----
  const rest = text.split(' ').filter((w) => w && !FILLER.has(w) && w !== 'in' && w !== 'at');
  if (rest.length) filters.q = rest.join(' ');

  return filters;
}
