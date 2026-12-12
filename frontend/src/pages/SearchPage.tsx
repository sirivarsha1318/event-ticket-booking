import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, type SmartFilters } from '../lib/api';
import { CATEGORIES, type EventItem } from '../lib/types';
import { formatCategory, formatDate, formatPrice, formatTime } from '../lib/format';
import { bookingBlockReason, FEW_SEATS_LEFT } from '../lib/rules';
import { EventArt } from '../components/EventArt';
import { EventCalendar } from '../components/EventCalendar';
import { Badge, Button, Card, Chip, EmptyState, ErrorText, Field, Input, Spinner } from '../components/ui';

const FILTER_KEYS = ['q', 'city', 'category', 'from', 'to', 'minPrice', 'maxPrice', 'sort', 'asked'] as const;
type Filters = Partial<Record<(typeof FILTER_KEYS)[number], string>>;

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const applied: Filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) ?? undefined]));
  const [draft, setDraft] = useState<Filters>(applied);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState('');
  const [eventDates, setEventDates] = useState<Set<string>>(new Set());

  // Days that have upcoming events, for the calendar dots (UTC days, like the API).
  useEffect(() => {
    api
      .listEvents()
      .then(({ events: all }) => setEventDates(new Set(all.map((e) => e.startsAt.slice(0, 10)))))
      .catch(() => undefined);
  }, []);

  // Smart search: ?smart=<sentence> is converted into the regular filters below.
  const smart = params.get('smart');
  const asked = params.get('asked');
  useEffect(() => {
    if (!smart) return;
    api
      .smartSearch(smart)
      .then(({ interpreted }) => {
        const next: Record<string, string> = { asked: smart };
        Object.entries(interpreted).forEach(([k, v]) => v !== undefined && (next[k] = String(v)));
        setDraft(next as Filters);
        setParams(next, { replace: true });
      })
      .catch((err) => setError(err.message));
  }, [smart, setParams]);

  const paramsKey = params.toString();
  useEffect(() => {
    if (smart) return; // wait until the sentence has been turned into filters
    setEvents(null);
    setError('');
    const current = Object.fromEntries(new URLSearchParams(paramsKey));
    delete current.asked;
    api
      .searchEvents(current)
      .then((res) => setEvents(res.events))
      .catch((err) => {
        setError(err.message);
        setEvents([]);
      });
  }, [paramsKey, smart]);

  const update = (key: keyof Filters, value: string) => setDraft((d) => ({ ...d, [key]: value || undefined }));

  function apply(next: Filters) {
    const clean = Object.fromEntries(Object.entries(next).filter(([k, v]) => v && k !== 'asked')) as Record<string, string>;
    setParams(clean);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    apply({ ...draft });
  }

  function clearFilters() {
    setDraft({});
    setParams({});
  }

  const sort = applied.sort ?? 'date';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-semibold">{applied.asked ? `Results for “${applied.asked}”` : applied.q ? `Results for “${applied.q}”` : "All upcoming events"}</h1>
          {events && <p className="mt-1 text-sm text-dim">{events.length} events found</p>}
        </div>
        <div className="flex items-center gap-2 text-xs text-dim">
          Sort by
          {(['date', 'price'] as const).map((s) => (
            <Chip key={s} active={sort === s} onClick={() => apply({ ...applied, sort: s })}>
              {s === 'date' ? 'Date' : 'Price'}
            </Chip>
          ))}
        </div>
      </div>

      {asked && <SmartBanner sentence={asked} filters={applied as SmartFilters} />}

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <form onSubmit={onSubmit}>
          <Card className="space-y-5 p-5">
            <h2 className="text-lg font-semibold">Filters</h2>
            <Field label="Search">
              <Input value={draft.q ?? ''} onChange={(e) => update('q', e.target.value)} placeholder="Name, venue or city" />
            </Field>
            <div>
              <p className="mb-2 text-xs text-muted">Pick a day</p>
              <EventCalendar
                eventDates={eventDates}
                selected={applied.from && applied.from === applied.to ? applied.from : undefined}
                onPick={(date) => {
                  setDraft((d) => ({ ...d, from: date, to: date }));
                  apply({ ...applied, asked: undefined, from: date, to: date });
                }}
              />
            </div>
            <div>
              <p className="mb-2 text-xs text-muted">Or a date range</p>
              <div className="grid grid-cols-2 gap-2">
                <Field label="From">
                  <Input type="date" value={draft.from ?? ''} onChange={(e) => update('from', e.target.value)} />
                </Field>
                <Field label="To">
                  <Input type="date" value={draft.to ?? ''} onChange={(e) => update('to', e.target.value)} />
                </Field>
              </div>
            </div>
            <Field label="Location (city)">
              <Input value={draft.city ?? ''} onChange={(e) => update('city', e.target.value)} placeholder="Anywhere" />
            </Field>
            <div>
              <p className="mb-2 text-xs text-muted">Price per ticket ($)</p>
              <div className="grid grid-cols-2 gap-2">
                <Input type="number" min={0} aria-label="Min price" placeholder="Min" value={draft.minPrice ?? ''} onChange={(e) => update('minPrice', e.target.value)} />
                <Input type="number" min={0} aria-label="Max price" placeholder="Max" value={draft.maxPrice ?? ''} onChange={(e) => update('maxPrice', e.target.value)} />
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs text-muted">Category</p>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <Chip key={c} active={draft.category === c} onClick={() => update('category', draft.category === c ? '' : c)}>
                    {formatCategory(c)}
                  </Chip>
                ))}
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full">
              Show events
            </Button>
            <Button type="button" variant="secondary" size="sm" className="w-full" onClick={clearFilters}>
              Clear filters
            </Button>
          </Card>
        </form>

        <div className="space-y-3">
          <ErrorText>{error}</ErrorText>
          {!events && <Spinner />}
          {events && events.length === 0 && !error && (
            <EmptyState
              title="No events found"
              text="Try a different search or remove some filters."
              action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>}
            />
          )}
          {events?.map((event) => {
            const blocked = bookingBlockReason(event);
            return (
              <Card key={event.id} className="flex flex-col gap-4 rounded-[28px] p-4 sm:flex-row sm:items-center">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl">
                  <EventArt event={event} compact />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xl font-semibold">{event.name}</h3>
                  <p className="text-xs text-dim">
                    {formatDate(event.startsAt)} · {formatTime(event.startsAt)} · {event.venue}, {event.city}
                  </p>
                  <p className="mt-1 text-xs text-mint">
                    {formatCategory(event.category)} · {formatPrice(event.price)} per ticket
                  </p>
                </div>
                <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                  {blocked === 'Sold out' && <Badge tone="warn">Sold out</Badge>}
                  {!blocked && event.seatsAvailable < FEW_SEATS_LEFT && <Badge tone="warn">Few left</Badge>}
                  <Button size="sm" variant={blocked ? 'secondary' : 'primary'} disabled={!!blocked} onClick={() => navigate(`/events/${event.id}`)}>
                    {blocked ?? 'Get tickets'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Shows how a plain-English search was understood, e.g. Comedy · london · up to $50. */
function SmartBanner({ sentence, filters }: { sentence: string; filters: SmartFilters }) {
  const parts: string[] = [];
  if (filters.category) parts.push(formatCategory(filters.category));
  if (filters.city) parts.push(`in ${filters.city}`);
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined) parts.push(`${formatPrice(Number(filters.minPrice))}–${formatPrice(Number(filters.maxPrice))}`);
  else if (filters.maxPrice !== undefined) parts.push(Number(filters.maxPrice) === 0 ? 'free' : `up to ${formatPrice(Number(filters.maxPrice))}`);
  else if (filters.minPrice !== undefined) parts.push(`from ${formatPrice(Number(filters.minPrice))}`);
  if (filters.from && filters.to) parts.push(filters.from === filters.to ? filters.from : `${filters.from} → ${filters.to}`);
  if (filters.q) parts.push(`“${filters.q}”`);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-[28px] border border-mint/30 bg-mint/5 px-5 py-4 text-sm">
      <span className="font-semibold text-mint">✦ Smart search</span>
      <span className="text-muted">“{sentence}”</span>
      <span className="text-dim">→</span>
      {parts.length ? parts.map((p) => <span key={p} className="rounded-full bg-white/10 px-3 py-1 text-text">{p}</span>) : <span className="text-dim">all upcoming events</span>}
    </div>
  );
}
