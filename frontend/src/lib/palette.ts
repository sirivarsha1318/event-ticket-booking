import type { EventItem } from './types';

/** Each artist gets their own colours, used for the poster glow, accents and ticket paper. */
export interface ArtistPalette {
  accent: string; // buttons, highlights
  glow: string; // soft background glow behind the poster
  paper: string; // ticket paper colour
  ink: string; // ticket text accent
}

const PALETTES: ArtistPalette[] = [
  { accent: '#e8642f', glow: 'rgba(232,100,47,0.35)', paper: '#f8e8de', ink: '#c0563d' },
  { accent: '#3fa3a3', glow: 'rgba(63,163,163,0.35)', paper: '#e2f4f1', ink: '#2b7d7d' },
  { accent: '#8fa8d9', glow: 'rgba(143,168,217,0.35)', paper: '#e6ecf8', ink: '#3d5a99' },
  { accent: '#d98fb8', glow: 'rgba(217,143,184,0.35)', paper: '#f7e4ee', ink: '#a24d7c' },
  { accent: '#e3c15a', glow: 'rgba(227,193,90,0.35)', paper: '#f7f0d8', ink: '#9a7a1c' },
  { accent: '#9fd99a', glow: 'rgba(159,217,154,0.35)', paper: '#e6f5e3', ink: '#3f7d3a' },
];

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11);

export const paletteFor = (event: Pick<EventItem, 'name'>): ArtistPalette => PALETTES[hash(event.name) % PALETTES.length];

/** The shared name that lets the browser morph an event's artwork between pages. */
export const artTransitionName = (eventId: string) => `art-${eventId.replace(/[^a-zA-Z0-9-]/g, '')}`;
