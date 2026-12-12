import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { EventItem } from '../lib/types';
import { formatPrice } from '../lib/format';
import { bookingBlockReason } from '../lib/rules';
import { Logo } from '../components/Logo';
import { EventArt } from '../components/EventArt';
import { artTransitionName } from '../lib/palette';
import { navigateWithTransition } from '../lib/transition';
import { Badge, Button, EmptyState, ErrorText, Spinner, cx } from '../components/ui';

const TRANSITION_MS = 700;

type Transition = { from: number; to: number; direction: 'forward' | 'back' } | null;

/**
 * Featured-artist carousel (Figma "Artist" slides). Loops through the featured events,
 * starting at the first one (or at the event in ?event=). "Next" sends the current
 * slide out to the bottom-left while the next rises from the bottom; "Prev" reverses it.
 */
export function FeaturedPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const [transition, setTransition] = useState<Transition>(null);

  useEffect(() => {
    api
      .listEvents()
      .then(({ events: list }) => {
        // Slides are the featured events (4 in the Figma design). If a Discover card
        // opened a non-featured event, that event gets a slide too, so it can be shown.
        const featured = list.filter((e) => e.featured);
        const slides = featured.length > 0 ? featured : list;
        const requested = list.find((e) => e.id === params.get('event'));
        const withRequested = requested && !slides.includes(requested) ? [requested, ...slides] : slides;
        setEvents(withRequested);
        setIndex(Math.max(requested ? withRequested.indexOf(requested) : 0, 0));
      })
      .catch((err) => setError(err.message));
  }, [params]);

  const count = events?.length ?? 0;

  const goTo = useCallback(
    (to: number, direction: 'forward' | 'back') => {
      if (transition || count < 2 || to === index) return;
      setTransition({ from: index, to, direction });
      setIndex(to);
      window.setTimeout(() => setTransition(null), TRANSITION_MS);
    },
    [transition, count, index],
  );

  const next = useCallback(() => goTo((index + 1) % count, 'forward'), [goTo, index, count]);
  const prev = useCallback(() => goTo((index - 1 + count) % count, 'back'), [goTo, index, count]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  const current = events?.[index];
  const leaving = transition ? events?.[transition.from] : undefined;

  const frame = useMemo(
    () => 'relative mx-auto h-[calc(100vh-1rem)] max-w-[1550px] overflow-hidden rounded-[40px] border-[1.7px] border-[#ffffff9e] sm:h-[calc(100vh-3rem)] lg:h-[952px] lg:max-h-[calc(100vh-4rem)] lg:rounded-[90px]',
    [],
  );

  return (
    <div className="min-h-screen bg-black p-2 sm:p-6 lg:px-[89px] lg:py-8">
      <div className={frame} style={{ background: 'linear-gradient(180deg, rgba(54,105,38,0.2), rgba(21,12,45,0.2)), #101119f0' }}>
        {error && <div className="p-10"><ErrorText>{error}</ErrorText></div>}
        {!events && !error && <div className="pt-40"><Spinner /></div>}
        {events && count === 0 && (
          <div className="p-10">
            <EmptyState title="No upcoming events" text="Check back soon." />
          </div>
        )}

        {/* Slides */}
        {leaving && (
          <Slide key={`out-${leaving.id}`} event={leaving} className={transition?.direction === 'forward' ? 'slide-exit-forward' : 'slide-exit-back'} />
        )}
        {current && (
          <Slide
            key={`in-${current.id}-${index}`}
            event={current}
            className={transition ? (transition.direction === 'forward' ? 'slide-enter-forward' : 'slide-enter-back') : ''}
            onBook={() => navigateWithTransition(navigate, `/events/${current.id}`, { state: { event: current } })}
          />
        )}

        {/* Chrome (stays still while slides move) */}
        <Link to="/discover" aria-label="Queue home" className="absolute left-6 top-6 z-20 lg:left-12 lg:top-10">
          <Logo showWord={false} />
        </Link>
        {count > 1 && (
          <div className="absolute left-1/2 top-6 z-20 flex -translate-x-1/2 gap-2.5 lg:top-[22px]" role="tablist" aria-label="Choose event">
            {events!.map((e, i) => (
              <button
                key={e.id}
                role="tab"
                aria-selected={i === index}
                aria-label={`Show ${e.name}`}
                onClick={() => goTo(i, i > index ? 'forward' : 'back')}
                className={cx('h-2.5 rounded-[5px] transition-all', i === index ? 'w-[30px] bg-mint' : 'w-2.5 bg-white/35 hover:bg-white/60')}
              />
            ))}
          </div>
        )}
        <Link
          to="/discover"
          className="absolute right-6 top-5 z-20 flex items-center gap-2.5 rounded-full border border-[#ffffff2e] bg-[#0c0e148c] py-3 pl-5 pr-[22px] text-sm font-medium text-text backdrop-blur-[12px] hover:border-mint/60 lg:right-12 lg:top-[14px]"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" fill="#cbf2ec">
            <rect x="3" y="4" width="3" height="12" rx="1" />
            <rect x="8.5" y="4" width="3" height="12" rx="1" />
            <rect x="14" y="4" width="3" height="12" rx="1" />
          </svg>
          View in columns
        </Link>

        {count > 1 && (
          <>
            <ArrowButton side="left" label="Previous event" onClick={prev} />
            <ArrowButton side="right" label="Next event" onClick={next} />
            <button
              onClick={next}
              className="absolute bottom-6 right-6 z-20 flex items-center gap-3 rounded-full border border-[#ffffff2e] bg-[#0c0e148c] px-[22px] py-3 text-sm font-medium text-text backdrop-blur-[12px] hover:border-mint/60 lg:bottom-[52px] lg:right-12"
            >
              Next artist
              <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-mint">
                <Chevron direction="right" small />
              </span>
            </button>
          </>
        )}

        {current && (
          <div className="absolute bottom-24 left-6 z-20 hidden flex-col gap-[5px] rounded-[28px] border border-[#ffffff2e] bg-[#0c0e148c] px-6 py-[18px] backdrop-blur-[12px] md:flex lg:bottom-[37px] lg:left-12">
            <p className="text-[11px] font-semibold tracking-[1.54px] text-mint">NEXT SHOW</p>
            <p className="text-[15px] font-medium text-text">
              {new Date(current.startsAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(',', '')} · {current.venue},{' '}
              {current.city}
            </p>
            <p className="text-[13px] text-muted">{formatPrice(current.price)} per ticket</p>
          </div>
        )}
      </div>
    </div>
  );
}

/** One full-panel slide: name in huge type behind, red arch, name tag and Book button. */
function Slide({ event, className, onBook }: { event: EventItem; className?: string; onBook?: () => void }) {
  const blocked = bookingBlockReason(event);
  return (
    <div className={cx('absolute inset-0', className)} aria-hidden={!onBook}>
      <div className="absolute inset-0">
        <EventArt event={event} transitionName={onBook ? artTransitionName(event.id) : undefined} />
      </div>
      {/* Darkens photos at the bottom so the name tag and buttons stay readable */}
      {event.imageUrl && <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />}
      <div className="absolute bottom-[14%] left-1/2 flex w-[min(560px,88%)] -translate-x-1/2 flex-col items-center gap-[18px] lg:bottom-[78px]">
        <div className="flex h-16 w-full items-center justify-center gap-3 rounded-full border border-[#ffffff4d] bg-[#0c0e148c] px-6 backdrop-blur-[12px] sm:h-20">
          <h1 className="truncate text-2xl font-semibold tracking-[1.2px] text-text sm:text-[40px]">{event.name}</h1>
          {blocked && <Badge tone="warn">{blocked}</Badge>}
        </div>
        {onBook && (
          <Button size="lg" className="h-[60px] w-[300px] max-w-full text-xl tracking-[0.6px]" disabled={!!blocked} onClick={onBook}>
            {blocked ?? 'Book tickets'}
          </Button>
        )}
      </div>
    </div>
  );
}

function ArrowButton({ side, label, onClick }: { side: 'left' | 'right'; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={cx(
        'absolute top-1/2 z-20 hidden h-16 w-16 -translate-y-1/2 items-center justify-center rounded-full border border-[#ffffff2e] bg-[#0c0e148c] backdrop-blur-[12px] hover:border-mint/60 sm:flex',
        side === 'left' ? 'left-6 lg:left-10' : 'right-6 lg:right-10',
      )}
    >
      <Chevron direction={side} />
    </button>
  );
}

function Chevron({ direction, small }: { direction: 'left' | 'right'; small?: boolean }) {
  const size = small ? 16 : 26;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={direction === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}
        stroke={small ? '#101d20' : '#f8fbfa'}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
