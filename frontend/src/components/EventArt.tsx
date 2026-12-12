import type { EventItem } from '../lib/types';
import { cx } from './ui';

/** Category colours for the stage lights and backdrop tint. */
const palette: Record<string, { light: string; tint: string; arch: string }> = {
  CONCERT: { light: '#cbf2ec', tint: 'rgba(54,105,38,0.25)', arch: '#a8312f' },
  CONFERENCE: { light: '#8fa8d9', tint: 'rgba(40,70,140,0.3)', arch: '#2b4a8a' },
  FESTIVAL: { light: '#f5b08f', tint: 'rgba(160,90,30,0.3)', arch: '#c0563d' },
  COMEDY: { light: '#ffd27a', tint: 'rgba(170,110,30,0.3)', arch: '#b5502c' },
  SPORTS: { light: '#b8f2a0', tint: 'rgba(40,120,60,0.3)', arch: '#2f6b3a' },
  THEATRE: { light: '#e3b6f5', tint: 'rgba(110,40,120,0.3)', arch: '#7a2f5a' },
};

/** Simple deterministic number from the event name, used to vary the pose and lights. */
const seed = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * Event artwork: an original illustration in the Queue "Artist art" style
 * (the name in large type, stage lights, a red arch and a performer silhouette).
 * Uses the admin-provided image instead when there is one.
 */
export function EventArt({
  event,
  className,
  compact,
  transitionName,
}: {
  event: Pick<EventItem, 'name' | 'category' | 'imageUrl'>;
  className?: string;
  compact?: boolean;
  /** Shared view-transition-name so the artwork morphs between pages. */
  transitionName?: string;
}) {
  const style = transitionName ? { viewTransitionName: transitionName } : undefined;
  if (event.imageUrl) {
    return <img src={event.imageUrl} alt={event.name} style={style} className={cx('h-full w-full bg-panel object-cover', className)} />;
  }
  const colours = palette[event.category] ?? palette.CONCERT;
  const s = seed(event.name);
  const tilt = (s % 3) - 1; // -1, 0, 1: which way the performer leans
  const isMusic = event.category === 'CONCERT' || event.category === 'FESTIVAL';

  return (
    <div style={style} className={cx('relative h-full w-full overflow-hidden bg-panel', className)} role="img" aria-label={`${event.name} artwork`}>
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`bg-${s}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colours.tint} />
            <stop offset="100%" stopColor="rgba(21,12,45,0.25)" />
          </linearGradient>
          <linearGradient id={`beam-${s}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colours.light} stopOpacity="0.55" />
            <stop offset="100%" stopColor={colours.light} stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`arch-${s}`} cx="50%" cy="0%" r="100%">
            <stop offset="0%" stopColor={colours.arch} />
            <stop offset="100%" stopColor="#3a1416" />
          </radialGradient>
        </defs>
        <rect width="400" height="240" fill={`url(#bg-${s})`} />
        {/* Stage lights */}
        <polygon points={`${90 + (s % 30)},0 ${70 + (s % 30)},0 160,240 220,240`} fill={`url(#beam-${s})`} opacity="0.7" />
        <polygon points={`${310 - (s % 30)},0 ${330 - (s % 30)},0 240,240 180,240`} fill={`url(#beam-${s})`} opacity="0.7" />
        {/* Name in big type behind the performer */}
        {!compact && (
          <text x="200" y="78" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="900" fontSize="56" fill="#05070a" opacity="0.92" textLength={Math.min(360, event.name.length * 34)} lengthAdjust="spacingAndGlyphs">
            {event.name.toUpperCase()}
          </text>
        )}
        {/* Red arch */}
        <ellipse cx="200" cy="300" rx="260" ry="140" fill={`url(#arch-${s})`} />
        {/* Performer silhouette */}
        <g transform={`translate(200 240) rotate(${tilt * 4})`} fill="#07080c">
          <circle cx="0" cy="-150" r="17" />
          <path d="M-34 0 C-38 -50 -32 -100 -18 -126 Q0 -136 18 -126 C32 -100 38 -50 34 0 Z" />
          {isMusic ? (
            <>
              <path d={`M18 -118 L${42 + tilt * 6} -150`} stroke="#07080c" strokeWidth="9" strokeLinecap="round" />
              <circle cx={44 + tilt * 6} cy="-154" r="6" fill="#20232b" />
              <line x1="60" y1="0" x2="54" y2="-140" stroke="#20232b" strokeWidth="3" />
            </>
          ) : (
            <path d="M-18 -118 L-46 -96" stroke="#07080c" strokeWidth="9" strokeLinecap="round" />
          )}
        </g>
      </svg>
      {compact && <span className="absolute inset-x-1 bottom-1 truncate text-center text-[9px] font-semibold uppercase text-white/70">{event.name}</span>}
    </div>
  );
}
