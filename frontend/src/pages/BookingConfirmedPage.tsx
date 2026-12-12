import { Link, Navigate, useLocation } from 'react-router-dom';
import type { Booking } from '../lib/types';
import { bookingCode, formatDate, formatPrice, formatTime } from '../lib/format';
import { artTransitionName, paletteFor } from '../lib/palette';
import { EventArt } from '../components/EventArt';
import { Button } from '../components/ui';

/**
 * "You're going!" The event poster (shared view transition from checkout) lands as
 * the ticket's left panel, then the ticket folds open with the real booking reference.
 */
export function BookingConfirmedPage() {
  const state = useLocation().state as { booking?: Booking; seats?: string[]; paidWith?: string } | null;
  const booking = state?.booking;
  if (!booking) return <Navigate to="/my-tickets" replace />;
  const { event } = booking;
  const palette = paletteFor(event);
  const reference = bookingCode(booking.id);

  return (
    <div className="flex flex-col items-center gap-8 py-4 text-center">
      <div>
        <h1 className="text-3xl font-semibold sm:text-4xl">You’re going!</h1>
        <p className="mt-2 text-sm text-dim">Your booking is confirmed.</p>
      </div>

      <article
        aria-label={`Ticket ${reference}`}
        className="flex w-full max-w-3xl flex-col overflow-hidden rounded-[32px] text-left text-ink sm:flex-row"
        style={{ background: palette.paper, boxShadow: `0 40px 120px -30px ${palette.glow}` }}
      >
        {/* Poster panel: the artwork morphs into this slot */}
        <div className="h-48 shrink-0 sm:h-auto sm:w-64">
          <EventArt event={event} transitionName={artTransitionName(event.id)} />
        </div>

        <div className="ticket-fold flex flex-1 flex-col gap-4 p-6 sm:p-8">
          <p className="text-xs font-bold tracking-widest" style={{ color: palette.ink }}>
            ADMIT {booking.tickets}
          </p>
          <h2 className="text-3xl font-semibold sm:text-4xl">{event.name}</h2>
          <div>
            <p className="font-medium">
              {formatDate(event.startsAt)} · {formatTime(event.startsAt)}
            </p>
            <p className="text-sm text-ink/60">
              {event.venue}, {event.city}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[
              ['Tickets', String(booking.tickets)],
              ['Total', formatPrice(booking.totalPrice)],
              ['Status', booking.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-[10px] font-semibold tracking-widest text-ink/50">{label.toUpperCase()}</p>
                <p className="text-xl font-semibold">{value}</p>
              </div>
            ))}
          </div>
          {state?.seats && state.seats.length > 0 && <p className="text-sm font-medium text-ink/70">Seats: {state.seats.join(' · ')}</p>}
          {state?.paidWith && <p className="text-xs text-ink/50">Paid with {state.paidWith}</p>}
        </div>

        {/* Tear-off stub with the real booking reference */}
        <div className="stub-fold flex items-center justify-center border-t-2 border-dashed border-ink/20 p-5 sm:w-24 sm:border-l-2 sm:border-t-0">
          <div className="flex flex-col items-center gap-2 sm:rotate-[-90deg]">
            <span className="whitespace-nowrap font-mono text-sm font-semibold tracking-widest">{reference}</span>
            <span className="text-[10px] tracking-widest text-ink/50">BOOKING REF</span>
          </div>
        </div>
      </article>

      <Link to="/my-tickets">
        <Button variant="secondary">Back to my tickets</Button>
      </Link>
    </div>
  );
}
