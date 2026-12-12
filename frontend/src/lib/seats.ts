/**
 * Seat map for the "Choose your seats" screen (Figma "Select seats").
 * The API books a number of tickets (one price per ticket), so seats are a
 * front-end choice: taken seats are derived deterministically from the event id
 * so the same event always shows the same map.
 */
export type Tier = 'floor' | 'lower' | 'upper';

export interface Seat {
  id: string;
  label: string; // e.g. "Floor · Row C · Seat 7"
  tier: Tier;
  taken: boolean;
}

export interface Block {
  name: string;
  tier: Tier;
  rows: Seat[][];
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function block(eventId: string, name: string, section: string, tier: Tier, rows: number, cols: number, seatOffset = 0): Block {
  return {
    name,
    tier,
    rows: Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        const row = String.fromCharCode(65 + r);
        const seatNo = seatOffset + c + 1;
        const id = `${name}-${row}-${seatNo}`;
        return { id, label: `${section} · Row ${row} · Seat ${seatNo}`, tier, taken: hash(eventId + id) < 0.24 };
      }),
    ),
  };
}

export function buildSeatMap(eventId: string) {
  return {
    floor: block(eventId, 'floor', 'Floor', 'floor', 5, 14),
    lowerLeft: block(eventId, 'lower-left', 'Lower bowl L', 'lower', 5, 5),
    lowerCenter: block(eventId, 'lower-center', 'Lower bowl', 'lower', 4, 14),
    lowerRight: block(eventId, 'lower-right', 'Lower bowl R', 'lower', 5, 5),
    upperLeft: block(eventId, 'upper-left', 'Upper bowl L', 'upper', 4, 6),
    upperCenter: block(eventId, 'upper-center', 'Upper bowl', 'upper', 4, 14),
    upperRight: block(eventId, 'upper-right', 'Upper bowl R', 'upper', 4, 6),
  };
}

/** Remembers which seats were picked for a booking, so My tickets and the ticket can show them. */
export const seatStore = {
  save: (bookingId: string, labels: string[]) => {
    try {
      localStorage.setItem(`queue.seats.${bookingId}`, JSON.stringify(labels));
    } catch {
      /* ignore */
    }
  },
  get: (bookingId: string): string[] => {
    try {
      return JSON.parse(localStorage.getItem(`queue.seats.${bookingId}`) ?? '[]') as string[];
    } catch {
      return [];
    }
  },
};
