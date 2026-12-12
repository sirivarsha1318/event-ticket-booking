import { useNavigate } from 'react-router-dom';
import type { EventItem } from '../lib/types';
import { formatCardDate, formatPrice } from '../lib/format';
import { bookingBlockReason, FEW_SEATS_LEFT } from '../lib/rules';
import { artTransitionName } from '../lib/palette';
import { navigateWithTransition } from '../lib/transition';
import { Badge, Button } from './ui';
import { EventArt } from './EventArt';

/** "Event card" from the Figma components frame. */
export function EventCard({ event }: { event: EventItem }) {
  const navigate = useNavigate();
  const blocked = bookingBlockReason(event);
  const open = () => navigateWithTransition(navigate, `/events/${event.id}`, { state: { event } });

  return (
    <article
      role="link"
      tabIndex={0}
      aria-label={`${event.name}: open event`}
      onClick={open}
      onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && open()}
      className="flex cursor-pointer flex-col gap-3 rounded-[32px] border border-[#ffffff24] bg-[#0c0e149e] p-4 backdrop-blur-[24px] transition hover:border-mint/40"
    >
      <div className="relative h-[150px] overflow-hidden rounded-[22px] bg-panel">
        <EventArt event={event} transitionName={artTransitionName(event.id)} />
        <div className="absolute left-3 top-3">
          {blocked === 'Sold out' && <Badge tone="warn">Sold out</Badge>}
          {!blocked && event.seatsAvailable < FEW_SEATS_LEFT && <Badge tone="warn">Few left</Badge>}
        </div>
      </div>
      <p className="text-xs font-semibold text-mint">{formatCardDate(event.startsAt)}</p>
      <h3 className="truncate text-[22px] font-semibold text-text">{event.name}</h3>
      <p className="truncate text-[13px] text-muted">
        {event.venue}, {event.city}
      </p>
      <div className="flex items-center justify-between">
        <p className="flex items-baseline gap-1.5">
          <span className="text-xs text-dim">Price</span>
          <span className="text-xl font-semibold text-text">{formatPrice(event.price)}</span>
        </p>
        <Button
          size="sm"
          disabled={!!blocked}
          onClick={(e) => {
            e.stopPropagation();
            open();
          }}
        >
          {blocked ?? 'Get tickets'}
        </Button>
      </div>
    </article>
  );
}
