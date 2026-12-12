import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { CATEGORIES, type EventItem } from '../lib/types';
import { formatCategory, formatDate, formatPrice, formatTime } from '../lib/format';
import { bookingBlockReason, FEW_SEATS_LEFT } from '../lib/rules';
import { EventArt } from '../components/EventArt';
import { Badge, Button, Card, Chip, EmptyState, ErrorText, Field, Input, Spinner } from '../components/ui';

const FILTER_KEYS = ['q', 'city', 'category', 'from', 'to', 'minPrice', 'maxPrice', 'sort'] as const;
type Filters = Partial<Record<(typeof FILTER_KEYS)[number], string>>;

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const applied: Filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) ?? undefined]));
  const [draft, setDraft] = useState<Filters>(applied);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState('');

  const paramsKey = params.toString();
  useEffect(() => {
    setEvents(null);
    setError('');
    const current = Object.fromEntries(new URLSearchParams(paramsKey));
    api
      .searchEvents(current)
      .then((res) => setEvents(res.events))
      .catch((err) => {
        setError(err.message);
        setEvents([]);
      });
  }, [paramsKey]);

  const update = (key: keyof Filters, value: string) => setDraft((d) => ({ ...d, [key]: value || undefined }));

  function apply(next: Filters) {
    const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v)) as Record<string, string>;
    setParams(clean);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    apply(draft);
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
          <h1 className="text-3xl font-semibold">{applied.q ? `Results for “${applied.q}”` : 'All upcoming events'}</h1>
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

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <form onSubmit={onSubmit}>
          <Card className="space-y-5 p-5">
            <h2 className="text-lg font-semibold">Filters</h2>
            <Field label="Search">
              <Input value={draft.q ?? ''} onChange={(e) => update('q', e.target.value)} placeholder="Name, venue or city" />
            </Field>
            <div>
              <p className="mb-2 text-xs text-muted">Date range</p>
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
