import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import type { EventItem } from '../lib/types';
import { formatCategory, formatDate, formatPrice, formatTime } from '../lib/format';
import { bookingBlockReason } from '../lib/rules';
import { EventArt } from '../components/EventArt';
import { Badge, Button, Card, ErrorText, Spinner } from '../components/ui';

const MAX_TICKETS_PER_BOOKING = 10;

export function BookPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loadError, setLoadError] = useState('');
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .getEvent(id)
      .then((res) => setEvent(res.event))
      .catch((err) => setLoadError(err.message));
  }, [id]);

  if (loadError) return <ErrorText>{loadError}</ErrorText>;
  if (!event) return <Spinner />;

  const blocked = bookingBlockReason(event);
  // Cap at the seats left, and at 10 per booking to keep the picker sensible.
  const max = Math.min(MAX_TICKETS_PER_BOOKING, event.seatsAvailable);
  const quantity = blocked ? 0 : tickets;

  async function confirm() {
    setError('');
    setBusy(true);
    try {
      const { booking } = await api.bookTickets(id, tickets);
      navigate('/booking-confirmed', { state: { booking } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Booking failed. Please try again.');
      // Seats may have changed (e.g. someone else booked): refresh the event.
      api.getEvent(id).then((res) => setEvent(res.event)).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  const details: [string, string][] = [
    ['Date', formatDate(event.startsAt)],
    ['Time', formatTime(event.startsAt)],
    ['Price per ticket', formatPrice(event.price)],
    ['Venue', event.venue],
    ['City', event.city],
    ['Seats available', String(event.seatsAvailable)],
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold">Book tickets</h1>
          {blocked && <Badge tone="warn">{blocked}</Badge>}
        </div>
        <p className="mt-1 text-sm text-dim">
          {event.name} · {formatDate(event.startsAt)} · {event.venue}, {event.city}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Event details</h2>
            <Card className="grid grid-cols-2 gap-5 p-6 sm:grid-cols-3">
              {details.map(([label, value]) => (
                <div key={label}>
                  <p className="text-[10px] font-semibold tracking-widest text-dim">{label.toUpperCase()}</p>
                  <p className="mt-1 text-sm">{value}</p>
                </div>
              ))}
            </Card>
          </section>
          <div className="aspect-[16/7] overflow-hidden rounded-3xl">
            <EventArt event={event} />
          </div>
          {(event.subtitle || event.description) && (
            <Card className="space-y-2 p-6">
              <p className="text-xs text-mint">{formatCategory(event.category)}{event.subtitle ? ` · ${event.subtitle}` : ''}</p>
              {event.description && <p className="text-sm text-muted">{event.description}</p>}
            </Card>
          )}
        </div>

        <Card className="flex h-fit flex-col gap-5 p-6 lg:sticky lg:top-6">
          <h2 className="text-lg font-semibold">Quantity</h2>
          <div className="flex items-center gap-4">
            <button
              aria-label="Fewer tickets"
              disabled={!!blocked || tickets <= 1}
              onClick={() => setTickets((t) => t - 1)}
              className="h-10 w-10 rounded-full border border-white/20 text-lg disabled:opacity-30"
            >
              −
            </button>
            <span className="w-8 text-center text-2xl font-semibold" aria-live="polite">
              {quantity}
            </span>
            <button
              aria-label="More tickets"
              disabled={!!blocked || tickets >= max}
              onClick={() => setTickets((t) => t + 1)}
              className="h-10 w-10 rounded-full border border-white/20 text-lg disabled:opacity-30"
            >
              +
            </button>
          </div>
          {!blocked && (
            <div className="space-y-3 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-muted">
                <span>Tickets × {tickets}</span>
                <span>{formatPrice(event.price * tickets)}</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3 text-base font-semibold">
                <span>Total</span>
                <span>{formatPrice(event.price * tickets)}</span>
              </div>
            </div>
          )}
          <ErrorText>{error}</ErrorText>
          <Button size="lg" variant={blocked ? 'secondary' : 'primary'} disabled={!!blocked || busy} onClick={confirm}>
            {blocked ?? (busy ? 'Booking…' : 'Confirm booking')}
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
