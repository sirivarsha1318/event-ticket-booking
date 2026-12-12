import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import type { Booking } from '../lib/types';
import { bookingCode, daysUntil, formatDate, formatPrice, formatTime } from '../lib/format';
import { canCancel, hasStarted } from '../lib/rules';
import { seatStore } from '../lib/seats';
import { EventArt } from '../components/EventArt';
import { Modal } from '../components/Modal';
import { Badge, Button, Card, Chip, EmptyState, ErrorText, Spinner, cx } from '../components/ui';

export function MyTicketsPage() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const [cancelError, setCancelError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api
      .myBookings()
      .then((res) => setBookings(res.bookings))
      .catch((err) => setError(err.message));
  }, []);
  useEffect(load, [load]);

  const { upcoming, past } = useMemo(() => {
    const all = bookings ?? [];
    return {
      upcoming: all.filter((b) => !hasStarted(b.event)).sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt)),
      past: all.filter((b) => hasStarted(b.event)),
    };
  }, [bookings]);

  const nextUp = upcoming.find((b) => b.status === 'CONFIRMED');
  const list = tab === 'upcoming' ? upcoming : past;
  const confirmedUpcoming = upcoming.filter((b) => b.status === 'CONFIRMED').length;
  const cancelled = (bookings ?? []).filter((b) => b.status === 'CANCELLED').length;

  async function confirmCancel() {
    if (!toCancel) return;
    setBusy(true);
    setCancelError('');
    try {
      await api.cancelBooking(toCancel.id);
      setToCancel(null);
      load();
    } catch (err) {
      setCancelError(err instanceof ApiError ? err.message : 'Could not cancel. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-semibold">My tickets</h1>
          {bookings && (
            <p className="mt-1 text-sm text-dim">
              {confirmedUpcoming} upcoming · {cancelled} cancelled
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Chip active={tab === 'upcoming'} onClick={() => setTab('upcoming')}>
            Upcoming
          </Chip>
          <Chip active={tab === 'past'} onClick={() => setTab('past')}>
            Past
          </Chip>
        </div>
      </div>

      <ErrorText>{error}</ErrorText>
      {!bookings && !error && <Spinner />}

      {bookings && bookings.length === 0 && (
        <EmptyState
          title="No bookings yet"
          text="When you book tickets they will show up here."
          action={<Button onClick={() => navigate('/discover')}>Browse events</Button>}
        />
      )}

      {bookings && bookings.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {list.length === 0 && <p className="py-8 text-center text-sm text-dim">No {tab} bookings.</p>}
            {list.map((booking) => (
              <BookingRow key={booking.id} booking={booking} onCancel={() => setToCancel(booking)} />
            ))}
          </div>

          {nextUp && (
            <Card className="flex h-fit flex-col gap-4 p-5">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-muted">NEXT UP</p>
              <div className="aspect-[16/9] overflow-hidden rounded-2xl">
                <EventArt event={nextUp.event} />
              </div>
              <div>
                <h2 className="text-xl font-semibold">{nextUp.event.name}</h2>
                <p className="text-xs text-dim">
                  {formatDate(nextUp.event.startsAt)} · {nextUp.event.venue}
                </p>
              </div>
              <p className="flex items-baseline gap-2">
                <span className="text-4xl font-semibold">{daysUntil(nextUp.event.startsAt)}</span>
                <span className="text-sm text-muted">days to go</span>
              </p>
              <Button variant="secondary" onClick={() => setToCancel(nextUp)}>
                Cancel booking
              </Button>
            </Card>
          )}
        </div>
      )}

      {toCancel && (
        <Modal title="Cancel this booking?" onClose={() => setToCancel(null)}>
          <p className="text-sm text-muted">
            Your {toCancel.tickets} {toCancel.tickets === 1 ? 'ticket' : 'tickets'} for {toCancel.event.name} will be released and you
            won’t be able to use them.
          </p>
          <ErrorText>{cancelError}</ErrorText>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setToCancel(null)}>
              Keep booking
            </Button>
            <Button variant="danger" disabled={busy} onClick={confirmCancel}>
              {busy ? 'Cancelling…' : 'Cancel booking'}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function BookingRow({ booking, onCancel }: { booking: Booking; onCancel: () => void }) {
  const { event } = booking;
  const isCancelled = booking.status === 'CANCELLED';
  const ended = hasStarted(event);

  return (
    <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
        <EventArt event={event} compact />
      </div>
      <div className={cx('min-w-0 flex-1', isCancelled && 'opacity-50')}>
        <h3 className="text-lg font-semibold">{event.name}</h3>
        <p className="text-xs text-dim">
          {formatDate(event.startsAt)} · {formatTime(event.startsAt)} · {event.venue}, {event.city}
        </p>
        <p className="mt-1 text-xs text-mint">
          Booking {bookingCode(booking.id)} · {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} · {formatPrice(booking.totalPrice)}
        </p>
        {seatStore.get(booking.id).length > 0 && <p className="text-xs text-dim">{seatStore.get(booking.id).join(' · ')}</p>}
      </div>
      <div className="flex items-center gap-3 sm:flex-col sm:items-end">
        {isCancelled ? <Badge tone="warn">Cancelled</Badge> : ended ? <Badge>Event ended</Badge> : <Badge>Confirmed</Badge>}
        {canCancel(booking) && (
          <Button size="sm" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </Card>
  );
}
