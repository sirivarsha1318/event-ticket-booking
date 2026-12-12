import { useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { EventItem } from '../lib/types';
import { formatDate, formatPrice, formatTime } from '../lib/format';
import { bookingBlockReason } from '../lib/rules';
import { buildSeatMap, type Block, type Seat } from '../lib/seats';
import { Button, Card, ErrorText, Spinner, cx } from '../components/ui';
import { EventArt } from '../components/EventArt';
import { artTransitionName } from '../lib/palette';
import { navigateWithTransition } from '../lib/transition';

const HOLD_SECONDS = 10 * 60;

const tierColour: Record<Seat['tier'], string> = {
  floor: 'bg-[#e8642f99] hover:bg-[#e8642f]',
  lower: 'bg-[#3fa3a399] hover:bg-[#3fa3a3]',
  upper: 'bg-[#8fa8d999] hover:bg-[#8fa8d9]',
};

/** "Choose your seats" (Figma "Select seats"). Pick exactly as many seats as tickets. */
export function SelectSeatsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const state = useLocation().state as { tickets?: number; event?: EventItem } | null;
  const tickets = state?.tickets;
  const [event, setEvent] = useState<EventItem | null>(state?.event?.id === id ? state.event : null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Seat[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(HOLD_SECONDS);

  useEffect(() => {
    api.getEvent(id).then((res) => setEvent(res.event)).catch((err) => setError(err.message));
  }, [id]);

  useEffect(() => {
    const timer = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const map = useMemo(() => buildSeatMap(id), [id]);

  if (!tickets) return <Navigate to={`/events/${id}`} replace />;
  if (error) return <ErrorText>{error}</ErrorText>;
  if (!event) return <Spinner />;
  if (bookingBlockReason(event)) return <Navigate to={`/events/${id}`} replace />;

  const expired = secondsLeft === 0;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  function toggle(seat: Seat) {
    if (seat.taken || expired) return;
    setSelected((current) => {
      if (current.some((s) => s.id === seat.id)) return current.filter((s) => s.id !== seat.id);
      if (current.length >= tickets!) return [...current.slice(1), seat]; // keep the newest picks
      return [...current, seat];
    });
  }

  const isSelected = (seat: Seat) => selected.some((s) => s.id === seat.id);

  const SeatBlock = ({ block, className }: { block: Block; className?: string }) => (
    <div className={cx('flex flex-col gap-2', className)}>
      {block.rows.map((row, r) => (
        <div key={r} className="flex gap-2">
          {row.map((seat) => (
            <button
              key={seat.id}
              type="button"
              aria-label={`${seat.label}${seat.taken ? ' (taken)' : ''}`}
              aria-pressed={isSelected(seat)}
              disabled={seat.taken}
              onClick={() => toggle(seat)}
              className={cx(
                'h-4 w-4 rounded-[5px] transition 2xl:h-[22px] 2xl:w-[22px] 2xl:rounded-[7px]',
                seat.taken ? 'cursor-not-allowed bg-[#ffffff14]' : isSelected(seat) ? 'border-2 border-white bg-mint' : tierColour[seat.tier],
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );

  const Label = ({ children }: { children: string }) => (
    <p className="mb-2 text-xs font-semibold tracking-[1.44px] text-dim">{children}</p>
  );

  return (
    <div className="space-y-[22px]">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-semibold sm:text-[40px] sm:leading-tight">Choose your seats</h1>
          <p className="text-base text-muted">
            {event.name} · {formatDate(event.startsAt)} · {formatTime(event.startsAt)} · {event.venue}
          </p>
        </div>
        <div className="flex items-center gap-2.5 rounded-full border border-[#e8642f99] bg-[#e8642f33] px-[22px] py-[13px] text-[15px] font-medium">
          <span className="h-2.5 w-2.5 rounded-full bg-orange" />
          {expired ? 'Hold expired: pick seats again' : `Seats held for ${mm}:${ss}`}
        </div>
      </div>

      <div className="grid gap-9 xl:grid-cols-[1fr_420px]">
        <section className="overflow-x-auto rounded-[40px] border border-[#ffffff24] bg-[#0c0e1480] p-6 backdrop-blur-[12px] sm:p-10">
          <div className="mx-auto w-max">
            <div className="mx-auto mb-8 w-[60%] rounded-[20px] bg-gradient-to-r from-[#f1fffc] to-[#ceeae5] py-2.5 text-center text-[13px] font-semibold tracking-[3.9px] text-ink">
              STAGE
            </div>
            <div className="flex justify-center">
              <div>
                <Label>FLOOR</Label>
                <SeatBlock block={map.floor} />
              </div>
            </div>
            <div className="mt-6 flex items-start gap-6 2xl:gap-12">
              <SeatBlock block={map.lowerLeft} className="mt-6" />
              <div>
                <Label>LOWER BOWL</Label>
                <SeatBlock block={map.lowerCenter} />
              </div>
              <SeatBlock block={map.lowerRight} className="mt-6" />
            </div>
            <div className="mt-6 flex items-start gap-6 2xl:gap-12">
              <SeatBlock block={map.upperLeft} className="mt-6" />
              <div>
                <Label>UPPER BOWL</Label>
                <SeatBlock block={map.upperCenter} />
              </div>
              <SeatBlock block={map.upperRight} className="mt-6" />
            </div>
            <div className="mt-10 flex gap-7 text-[13px] font-medium text-muted">
              {[
                ['bg-[#3fa3a399]', 'Available'],
                ['bg-mint', 'Selected'],
                ['bg-[#ffffff14]', 'Taken'],
              ].map(([swatch, label]) => (
                <span key={label} className="flex items-center gap-2.5">
                  <span className={cx('h-[18px] w-[18px] rounded-[6px]', swatch)} />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </section>

        <Card className="flex h-fit flex-col gap-4 rounded-[40px] p-7 xl:min-h-[640px]">
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
              <EventArt event={event} compact transitionName={artTransitionName(event.id)} />
            </div>
            <h2 className="text-[22px] font-semibold">Your order</h2>
          </div>
          <p className="text-sm text-muted">
            {tickets} {tickets === 1 ? 'seat' : 'seats'} · one price per ticket
          </p>
          <div className="h-px bg-[#ffffff1f]" />
          {selected.length === 0 && <p className="text-sm text-dim">Pick {tickets} {tickets === 1 ? 'seat' : 'seats'} on the map.</p>}
          {selected.map((seat) => (
            <div key={seat.id} className="flex items-center justify-between text-[15px]">
              <span className="font-medium">{seat.label}</span>
              <span className="font-semibold">{formatPrice(event.price)}</span>
            </div>
          ))}
          <div className="h-px bg-[#ffffff1f]" />
          <div className="flex items-center justify-between text-xl">
            <span className="font-medium">Total</span>
            <span className="font-semibold">{formatPrice(event.price * tickets)}</span>
          </div>
          <div className="flex-1" />
          <Button
            size="lg"
            className="w-full"
            disabled={selected.length !== tickets || expired}
            onClick={() => navigateWithTransition(navigate, `/events/${id}/checkout`, { state: { tickets, event, seats: selected.map((s) => s.label) } })}
          >
            {selected.length === tickets ? 'Continue to payment' : `Select ${tickets - selected.length} more`}
          </Button>
          <p className="text-[13px] leading-5 text-dim">Seats are held for you while you confirm. You can cancel any time from My tickets.</p>
        </Card>
      </div>
    </div>
  );
}
