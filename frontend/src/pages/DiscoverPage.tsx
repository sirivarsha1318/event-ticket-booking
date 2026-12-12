import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { CATEGORIES, type Category, type EventItem } from '../lib/types';
import { formatPrice, formatTime } from '../lib/format';
import { bookingBlockReason } from '../lib/rules';
import { EventArt } from '../components/EventArt';
import { artTransitionName } from '../lib/palette';
import { navigateWithTransition } from '../lib/transition';
import { EventCard } from '../components/EventCard';
import { Button, Chip, EmptyState, ErrorText, SearchField, Spinner } from '../components/ui';

export function DiscoverPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    api
      .listEvents()
      .then((res) => setEvents(res.events))
      .catch((err) => setError(err.message));
  }, []);

  const visible = useMemo(() => (events ?? []).filter((e) => !category || e.category === category), [events, category]);
  const featured = visible.find((e) => e.featured) ?? visible[0];
  const rest = visible.filter((e) => e.id !== featured?.id);

  function onSearch(e: FormEvent) {
    e.preventDefault();
    navigate(`/search?smart=${encodeURIComponent(query.trim())}`);
  }

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-semibold text-text sm:text-[40px] sm:leading-tight">Find your next live show</h1>
          <p className="text-base text-muted">Tickets for concerts, festivals, comedy and more</p>
        </div>
        <form onSubmit={onSearch} className="w-full md:w-[420px]">
          <SearchField aria-label="Search events" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try “comedy in London under $50 this weekend”" />
        </form>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Chip active={!category} onClick={() => setCategory(null)}>
          All events
        </Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
            {CHIP_LABELS[c]}
          </Chip>
        ))}
      </div>

      <ErrorText>{error}</ErrorText>
      {!events && !error && <Spinner />}

      {events && visible.length === 0 && (
        <EmptyState title="No upcoming events" text="Nothing in this category right now. Try another one." />
      )}

      {featured && (
        <section className="flex flex-col overflow-hidden rounded-[40px] border border-[#ffffff24] bg-[#0c0e148c] backdrop-blur-[12px] md:h-[230px] md:flex-row">
          <div className="flex flex-1 flex-col justify-center gap-2.5 px-6 py-8 sm:px-11">
            <p className="text-xs font-semibold tracking-[1.68px] text-mint">FEATURED</p>
            <h2 className="text-4xl font-semibold text-text sm:text-5xl">{featured.name}</h2>
            {featured.subtitle && <p className="text-base text-muted">{featured.subtitle}</p>}
            <p className="text-[15px] font-medium text-text">
              {formatCardDateShort(featured.startsAt)} · {formatTime(featured.startsAt)} · {featured.venue}, {featured.city}
            </p>
            <div className="flex items-center gap-5 pt-1">
              <Button size="lg" disabled={!!bookingBlockReason(featured)} onClick={() => navigateWithTransition(navigate, `/events/${featured.id}`, { state: { event: featured } })}>
                {bookingBlockReason(featured) ?? 'Get tickets'}
              </Button>
              <span className="text-base font-medium text-muted">{formatPrice(featured.price)} per ticket</span>
            </div>
          </div>
          <div className="h-56 w-full shrink-0 md:h-full md:w-[520px]">
            <EventArt event={featured} transitionName={artTransitionName(featured.id)} />
          </div>
        </section>
      )}

      {rest.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-[22px] font-semibold text-text">Trending near you</h2>
            <button onClick={() => navigate('/search')} className="text-[15px] font-medium text-mint hover:underline">
              See all
            </button>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rest.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Chip labels exactly as in the Figma filters row. */
const CHIP_LABELS: Record<Category, string> = {
  CONCERT: 'Concerts',
  CONFERENCE: 'Conference',
  FESTIVAL: 'Festivals',
  COMEDY: 'Comedy',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
};

/** "Sat 13 Mar" as in the featured banner. */
const formatCardDateShort = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
