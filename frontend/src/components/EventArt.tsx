import type { EventItem } from '../lib/types';
import { cx } from './ui';

/**
 * Event artwork in the Queue "Artist art" style: a tinted dark panel, the name in
 * large type and a red arch. Uses the admin-provided image instead when there is one.
 */
export function EventArt({ event, className, compact }: { event: Pick<EventItem, 'name' | 'category' | 'imageUrl'>; className?: string; compact?: boolean }) {
  if (event.imageUrl) {
    return <img src={event.imageUrl} alt={event.name} className={cx('h-full w-full bg-panel object-cover', className)} />;
  }
  return (
    <div className={cx('relative h-full w-full overflow-hidden bg-panel', className)} role="img" aria-label={event.name}>
      <div
        className="absolute inset-[6%] rounded-[18px] border border-white/40"
        style={{ backgroundImage: 'linear-gradient(180deg, rgba(54,105,38,0.2) 0%, rgba(21,12,45,0.2) 100%), linear-gradient(90deg, rgba(16,17,25,0.94), rgba(16,17,25,0.94))' }}
      />
      <span
        className={cx(
          'absolute inset-x-[8%] top-[10%] truncate text-center font-black uppercase leading-none tracking-tight text-[#05070a]',
          compact ? 'text-[10px]' : 'font-serif text-3xl sm:text-5xl',
        )}
        style={{ textShadow: '0 1px 0 rgba(255,255,255,0.06)' }}
      >
        {event.name}
      </span>
      <div className="absolute -bottom-[62%] left-1/2 aspect-square w-[120%] -translate-x-1/2 rounded-full bg-[#a8312f]" />
    </div>
  );
}
