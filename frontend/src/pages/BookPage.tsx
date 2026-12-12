import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { EventItem } from '../lib/types';
import { formatCategory, formatDate, formatPrice, formatTime } from '../lib/format';
import { bookingBlockReason } from '../lib/rules';
import { artTransitionName, paletteFor } from '../lib/palette';
import { navigateWithTransition } from '../lib/transition';
import { EventArt } from '../components/EventArt';
import { Badge, Button, Card, ErrorText, Spinner } from '../components/ui';

const MAX_TICKETS_PER_BOOKING = 10;

/**
 * Book tickets. The event's poster expands into the hero here (shared view transition
 * from Discover), with the key facts on top of it.
 */
export function BookPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  // Render straight away from the card's data so the poster can morph; then refresh from the API.
  const passed = (useLocation().state as { event?: EventItem } | null)?.event;
  const [event, setEvent] = useState<EventItem | null>(passed?.id === id ? passed : null);
  const [loadError, setLoadError] = useState('');
  const [tickets, setTickets] = useState(1);

  useEffect(() => {
    api
      .getEvent(id)
      .then((res) => setEvent(res.event))
      .catch((err) => setLoadError(err.message));
  }, [id]);

  if (loadError && !event) return <ErrorText>{loadError}</ErrorText>;
  if (!event) return <Spinner />;

  const blocked = bookingBlockReason(event);
  const max = Math.min(MAX_TICKETS_PER_BOOKING, event.seatsAvailable);
  const quantity = blocked ? 0 : Math.min(tickets, Math.max(max, 1));
  const palette = paletteFor(event);

  function chooseSeats() {
    navigateWithTransition(navigate, `/events/${id}/seats`, { state: { tickets: quantity, event } });
  }

  const facts: [string, string][] = [
    ['Date', formatDate(event.startsAt)],
    ['Time', formatTime(event.startsAt)],
    ['Venue', `${event.venue}, ${event.city}`],
    ['Price per ticket', formatPrice(event.price)],
    ['Seats left', blocked === 'Sold out' ? 'Sold out' : String(event.seatsAvailable)],
  ];

  return (
    <div className="space-y-6">
      {/* Poster hero: the card artwork lands here */}
      <section className="relative overflow-hidden rounded-[40px] border border-[#ffffff24]" style={{ boxShadow: `0 30px 120px -40px ${palette.glow}` }}>
        <div className="h-[300px] sm:h-[380px]">
          <EventArt event={event} transitionName={artTransitionName(event.id)} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 space-y-4 p-6 sm:p-9">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full px-3 py-1 text-xs font-semibold text-ink" style={{ background: palette.accent }}>
              {formatCategory(event.category)}
            </span>
            {blocked && <Badge tone="warn">{blocked}</Badge>}
          </div>
          <div>
            <h1 className="text-4xl font-semibold sm:text-6xl">{event.name}</h1>
            {event.subtitle && <p className="mt-1 text-base text-muted">{event.subtitle}</p>}
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-5">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-[10px] font-semibold tracking-widest text-dim">{label.toUpperCase()}</dt>
                <dd className="mt-0.5 text-sm font-medium text-text">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="space-y-3 p-6">
          <h2 className="text-lg font-semibold">About this event</h2>
          <p className="text-sm text-muted">{event.description || 'More details coming soon.'}</p>
          <p className="text-xs text-dim">Event code {event.code} · one price per ticket · no booking fee</p>
        </Card>

        <Card className="flex h-fit flex-col gap-5 p-6">
          <h2 className="text-lg font-semibold">Quantity</h2>
          <div className="flex items-center gap-4">
            <button
              aria-label="Fewer tickets"
              disabled={!!blocked || quantity <= 1}
              onClick={() => setTickets(quantity - 1)}
              className="h-10 w-10 rounded-full border border-white/20 text-lg disabled:opacity-30"
            >
              −
            </button>
            <span className="w-8 text-center text-2xl font-semibold" aria-live="polite">
              {quantity}
            </span>
            <button
              aria-label="More tickets"
              disabled={!!blocked || quantity >= max}
              onClick={() => setTickets(quantity + 1)}
              className="h-10 w-10 rounded-full border border-white/20 text-lg disabled:opacity-30"
            >
              +
            </button>
          </div>
          {!blocked && (
            <div className="space-y-3 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-muted">
                <span>Tickets × {quantity}</span>
                <span>{formatPrice(event.price * quantity)}</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3 text-base font-semibold">
                <span>Total</span>
                <span>{formatPrice(event.price * quantity)}</span>
              </div>
            </div>
          )}
          <Button size="lg" variant={blocked ? 'secondary' : 'primary'} disabled={!!blocked} onClick={chooseSeats}>
            {blocked ?? 'Choose seats'}
          </Button>
          <p className="text-xs text-dim">
            {blocked === 'Sold out'
              ? 'This event is sold out. Check back for more seats.'
              : blocked === 'Event ended'
                ? 'This event has already started.'
                : 'You can cancel any time before the event from My tickets.'}
          </p>
        </Card>
      </div>
    </div>
  );
}
