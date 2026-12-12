import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EventCard } from './EventCard';
import type { EventItem } from '../lib/types';

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'e1', code: 'QE-1', name: 'The Weeknd', subtitle: null, category: 'CONCERT',
  startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), price: 89, seatsAvailable: 240,
  venue: 'SoFi Stadium', city: 'Los Angeles', imageUrl: null, description: null, featured: false,
  createdAt: '', updatedAt: '', ...overrides,
});

const renderCard = (e: EventItem) => render(<MemoryRouter><EventCard event={e} /></MemoryRouter>);

describe('EventCard Book button', () => {
  it('is enabled for an upcoming event with seats', () => {
    renderCard(event());
    expect(screen.getByRole('button', { name: 'Get tickets' })).toBeEnabled();
  });

  it('is disabled and labelled "Sold out" when no seats are left', () => {
    renderCard(event({ seatsAvailable: 0 }));
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('is disabled and labelled "Event ended" once the event has started', () => {
    renderCard(event({ startsAt: new Date(Date.now() - 60_000).toISOString() }));
    expect(screen.getByRole('button', { name: 'Event ended' })).toBeDisabled();
  });

  it('shows a "Few left" badge when fewer than 50 seats remain', () => {
    renderCard(event({ seatsAvailable: 12 }));
    expect(screen.getByText('Few left')).toBeInTheDocument();
  });
});
