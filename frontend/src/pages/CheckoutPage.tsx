import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { api, ApiError } from '../lib/api';
import type { EventItem } from '../lib/types';
import { formatDate, formatPrice, formatTime } from '../lib/format';
import { brandSwatch, paymentsKey, type PaymentMethod } from '../lib/payments';
import { seatStore } from '../lib/seats';
import { usePersisted } from '../lib/usePersisted';
import { AddCardModal } from './account/PaymentMethodsPage';
import { Badge, Button, Card, ErrorText, Spinner, cx } from '../components/ui';
import { EventArt } from '../components/EventArt';
import { artTransitionName } from '../lib/palette';
import { navigateWithTransition } from '../lib/transition';

/** Payment step: choose a saved payment method, then confirm the booking. */
export function CheckoutPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const state = useLocation().state as { tickets?: number; seats?: string[]; event?: EventItem } | null;
  const [event, setEvent] = useState<EventItem | null>(state?.event?.id === id ? state.event : null);
  const [soldOut, setSoldOut] = useState(false);
  const [methods, saveMethods] = usePersisted<PaymentMethod[]>(paymentsKey(user?.id), []);
  const [chosen, setChosen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getEvent(id).then((res) => setEvent(res.event)).catch((err) => setError(err.message));
  }, [id]);

  useEffect(() => {
    if (!chosen && methods.length) setChosen((methods.find((m) => m.isDefault) ?? methods[0]).id);
  }, [methods, chosen]);

  if (!state?.tickets) return <Navigate to={`/events/${id}`} replace />;
  if (!event) return error ? <ErrorText>{error}</ErrorText> : <Spinner />;

  const tickets = state.tickets;
  const seats = state.seats ?? [];
  const total = event.price * tickets;

  async function pay() {
    setError('');
    setBusy(true);
    try {
      const { booking } = await api.bookTickets(id, tickets);
      seatStore.save(booking.id, seats);
      const method = methods.find((m) => m.id === chosen);
      navigateWithTransition(navigate, '/booking-confirmed', {
        state: { booking, seats, paidWith: method ? `${method.brand} ending ${method.last4}` : undefined },
      });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Payment could not be completed. Please try again.';
      // Someone else got the last seats first: show a clear sold-out state instead of a generic error.
      if (/sold out|seats available/i.test(message)) {
        setSoldOut(true);
        api.getEvent(id).then((res) => setEvent(res.event)).catch(() => undefined);
      }
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  if (soldOut) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5 py-16 text-center" role="alert">
        <span className="rounded-full border border-[#e8642fb3] bg-[#0c0e14c7] px-4 py-1.5 text-sm font-semibold text-peach">Sold out</span>
        <h1 className="text-3xl font-semibold sm:text-4xl">Sorry, those seats just went</h1>
        <p className="text-muted">
          Someone else booked the last {event.seatsAvailable === 0 ? 'seats' : 'tickets you wanted'} for <span className="text-text">{event.name}</span> a moment
          before you. You haven’t been charged.
        </p>
        <p className="text-sm text-dim">{error}</p>
        <div className="flex gap-3">
          <Button onClick={() => navigate('/discover')}>Find another event</Button>
          <Button variant="secondary" onClick={() => navigate(`/events/${id}`)}>
            Back to event
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-[22px]">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold sm:text-[40px] sm:leading-tight">Payment</h1>
        <p className="text-base text-muted">
          {event.name} · {formatDate(event.startsAt)} · {formatTime(event.startsAt)} · {event.venue}
        </p>
      </div>

      <div className="grid gap-9 xl:grid-cols-[1fr_420px]">
        <Card className="space-y-4 rounded-[40px] p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[22px] font-semibold">Payment method</h2>
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              Add card
            </Button>
          </div>

          {methods.length === 0 && (
            <div className="rounded-[28px] border border-dashed border-white/20 p-8 text-center">
              <p className="font-medium">No saved cards yet</p>
              <p className="mt-1 text-sm text-dim">Add a card to continue.</p>
              <Button className="mt-4" onClick={() => setAdding(true)}>
                Add payment method
              </Button>
            </div>
          )}

          <div role="radiogroup" aria-label="Payment method" className="space-y-3">
            {methods.map((m) => (
              <button
                key={m.id}
                role="radio"
                aria-checked={chosen === m.id}
                onClick={() => setChosen(m.id)}
                className={cx(
                  'flex w-full items-center gap-4 rounded-[28px] border p-4 text-left transition',
                  chosen === m.id ? 'border-mint bg-mint/5' : 'border-[#ffffff24] bg-[#0c0e149e] hover:border-white/40',
                )}
              >
                <span className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2', chosen === m.id ? 'border-mint' : 'border-white/40')}>
                  {chosen === m.id && <span className="h-2.5 w-2.5 rounded-full bg-mint" />}
                </span>
                <span className={cx('flex h-12 w-20 shrink-0 items-end rounded-xl bg-gradient-to-br p-2 text-[10px] font-semibold', brandSwatch[m.brand])}>{m.brand}</span>
                <span className="flex-1">
                  <span className="flex items-center gap-3 text-lg font-semibold">
                    {m.brand} ending {m.last4} {m.isDefault && <Badge>Default</Badge>}
                  </span>
                  <span className="text-[13px] text-muted">Expires {m.expiry}</span>
                </span>
              </button>
            ))}
          </div>

          <p className="rounded-2xl border border-mint/30 bg-mint/5 px-4 py-3 text-xs text-muted">
            Demo checkout: no card is charged. Your booking is confirmed as soon as you pay.
          </p>
        </Card>

        <Card className="flex h-fit flex-col gap-4 rounded-[40px] p-7 xl:min-h-[560px]">
          <h2 className="text-[22px] font-semibold">Order summary</h2>
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
              <EventArt event={event} compact transitionName={artTransitionName(event.id)} />
            </div>
            <div>
              <p className="font-semibold">{event.name}</p>
              <p className="text-xs text-dim">
                {formatDate(event.startsAt)} · {event.city}
              </p>
            </div>
          </div>
          <div className="h-px bg-[#ffffff1f]" />
          {(seats.length ? seats : Array.from({ length: tickets }, (_, i) => `Ticket ${i + 1}`)).map((label) => (
            <div key={label} className="flex items-center justify-between text-[15px]">
              <span className="font-medium">{label}</span>
              <span className="font-semibold">{formatPrice(event.price)}</span>
            </div>
          ))}
          <div className="h-px bg-[#ffffff1f]" />
          <div className="flex items-center justify-between text-xl">
            <span className="font-medium">Total</span>
            <span className="font-semibold">{formatPrice(total)}</span>
          </div>
          <div className="flex-1" />
          <ErrorText>{error}</ErrorText>
          <Button size="lg" className="w-full" disabled={!chosen || busy} onClick={pay}>
            {busy ? 'Processing…' : `Pay ${formatPrice(total)} and confirm`}
          </Button>
          <p className="text-[13px] leading-5 text-dim">You can cancel any time before the event from My tickets.</p>
        </Card>
      </div>

      {adding && (
        <AddCardModal
          onClose={() => setAdding(false)}
          onAdd={(m) => {
            const next = [...methods, { ...m, isDefault: methods.length === 0 }];
            saveMethods(next);
            setChosen(m.id);
            setAdding(false);
          }}
        />
      )}
    </div>
  );
}
