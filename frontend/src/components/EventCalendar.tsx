import { useMemo, useState } from 'react';
import { cx } from './ui';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const pretty = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/**
 * Month calendar for the search filters. Days with events get a dot; picking an empty
 * day suggests the next day that has events and jumps there in one click.
 * Dates are UTC days (YYYY-MM-DD), matching the API's date-only search.
 */
export function EventCalendar({
  eventDates,
  selected,
  onPick,
}: {
  eventDates: Set<string>;
  selected?: string;
  onPick: (date: string) => void;
}) {
  const today = new Date();
  const initial = selected ? new Date(`${selected}T00:00:00Z`) : today;
  const [view, setView] = useState({ year: initial.getUTCFullYear(), month: initial.getUTCMonth() });
  const [emptyPick, setEmptyPick] = useState<string | null>(null);

  const sortedDates = useMemo(() => [...eventDates].sort(), [eventDates]);
  const todayKey = ymd(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());

  const firstWeekday = (new Date(Date.UTC(view.year, view.month, 1)).getUTCDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(Date.UTC(view.year, view.month + 1, 0)).getUTCDate();
  const monthLabel = new Date(Date.UTC(view.year, view.month, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  const nextAvailable = emptyPick ? sortedDates.find((d) => d > emptyPick) : undefined;

  const moveMonth = (delta: number) =>
    setView(({ year, month }) => {
      const m = month + delta;
      return { year: year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 };
    });

  function pick(date: string) {
    if (eventDates.has(date)) {
      setEmptyPick(null);
      onPick(date);
    } else {
      setEmptyPick(date);
    }
  }

  function jump(date: string) {
    const d = new Date(`${date}T00:00:00Z`);
    setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
    setEmptyPick(null);
    onPick(date);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)} className="h-8 w-8 rounded-full text-muted hover:bg-white/10">
          ‹
        </button>
        <p className="text-sm font-medium">{monthLabel}</p>
        <button type="button" aria-label="Next month" onClick={() => moveMonth(1)} className="h-8 w-8 rounded-full text-muted hover:bg-white/10">
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-dim">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstWeekday }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const date = ymd(view.year, view.month, i + 1);
          const hasEvents = eventDates.has(date);
          const isPast = date < todayKey;
          return (
            <button
              key={date}
              type="button"
              disabled={isPast}
              onClick={() => pick(date)}
              aria-label={`${pretty(date)}${hasEvents ? ', has events' : ', no events'}`}
              aria-pressed={selected === date}
              className={cx(
                'relative flex h-9 flex-col items-center justify-center rounded-xl text-sm transition',
                selected === date ? 'bg-mint text-ink' : hasEvents ? 'text-text hover:bg-white/10' : 'text-dim hover:bg-white/5',
                isPast && 'cursor-not-allowed opacity-30',
              )}
            >
              {i + 1}
              {hasEvents && <span className={cx('absolute bottom-1 h-1 w-1 rounded-full', selected === date ? 'bg-ink' : 'bg-mint')} />}
            </button>
          );
        })}
      </div>
      {emptyPick && (
        <div role="status" className="rounded-2xl border border-white/10 bg-white/5 p-3 text-xs text-muted">
          No events on {pretty(emptyPick)}.{' '}
          {nextAvailable ? (
            <button type="button" onClick={() => jump(nextAvailable)} className="font-semibold text-mint hover:underline">
              Next: {pretty(nextAvailable)} →
            </button>
          ) : (
            'No later events yet.'
          )}
        </div>
      )}
    </div>
  );
}
