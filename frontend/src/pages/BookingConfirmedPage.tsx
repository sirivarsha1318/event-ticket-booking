import { Link, Navigate, useLocation } from 'react-router-dom';
import type { Booking } from '../lib/types';
import { bookingCode, formatDate, formatPrice, formatTime } from '../lib/format';
import { Button } from '../components/ui';

/** "You're going!" ticket, shown right after a successful booking. */
export function BookingConfirmedPage() {
  const state = useLocation().state as { booking?: Booking; seats?: string[]; paidWith?: string } | null;
  const booking = state?.booking;
  if (!booking) return <Navigate to="/my-tickets" replace />;
  const { event } = booking;

  return (
    <div className="flex flex-col items-center gap-8 py-6 text-center">
      <div>
        <h1 className="text-3xl font-semibold sm:text-4xl">You’re going!</h1>
        <p className="mt-2 text-sm text-dim">Your booking is confirmed.</p>
      </div>
      <div className="flex w-full max-w-2xl overflow-hidden rounded-3xl bg-[#f6f1e9] text-left text-ink shadow-2xl">
        <div className="hidden w-24 shrink-0 items-center justify-center border-r-2 border-dashed border-ink/20 sm:flex">
          <span className="rotate-[-90deg] whitespace-nowrap font-mono text-xs tracking-widest text-ink/60">{bookingCode(booking.id)}</span>
        </div>
        <div className="flex-1 space-y-4 p-6 sm:p-8">
          <p className="text-xs font-bold tracking-widest text-[#c0563d]">ADMIT {booking.tickets}</p>
          <h2 className="text-3xl font-semibold sm:text-4xl">{event.name}</h2>
          <div>
            <p className="font-medium">
              {formatDate(event.startsAt)} · {formatTime(event.startsAt)}
            </p>
            <p className="text-sm text-ink/60">
              {event.venue}, {event.city}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-2">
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
          {state?.seats && state.seats.length > 0 && (
            <p className="text-sm font-medium text-ink/70">Seats: {state.seats.join(' · ')}</p>
          )}
          <p className="text-xs text-ink/50">
            Booking {bookingCode(booking.id)}
            {state?.paidWith ? ` · Paid with ${state.paidWith}` : ''}
          </p>
        </div>
      </div>
      <Link to="/my-tickets">
        <Button variant="secondary">Back to my tickets</Button>
      </Link>
    </div>
  );
}
