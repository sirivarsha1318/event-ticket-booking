import type { Booking, EventItem, User } from './types';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';
const TOKEN_KEY = 'queue.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** An error returned by the API, carrying its HTTP status and { message }. */
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Fired when a request is rejected with 401 so the app can sign the user out. */
export const UNAUTHORIZED_EVENT = 'queue:unauthorized';

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(`${BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError(res.status, data.message ?? 'Something went wrong');
  }
  return data as T;
}

const toQuery = (params: Record<string, string | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => value && search.set(key, value));
  const text = search.toString();
  return text ? `?${text}` : '';
};

export type EventInput = Omit<EventItem, 'id' | 'createdAt' | 'updatedAt'>;

/** How the backend understood a plain-English search. */
export interface SmartFilters {
  q?: string;
  category?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  from?: string;
  to?: string;
}

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<{ user: Omit<User, 'role'> }>('/auth/register', { method: 'POST', body }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body }),

  listEvents: () => request<{ events: EventItem[] }>('/events'),
  searchEvents: (params: Record<string, string | undefined>) =>
    request<{ events: EventItem[] }>(`/events/search${toQuery(params)}`),
  getEvent: (id: string) => request<{ event: EventItem }>(`/events/${id}`),
  smartSearch: (q: string) =>
    request<{ interpreted: SmartFilters; events: EventItem[] }>(`/events/smart-search${toQuery({ q })}`),
  createEvent: (body: EventInput) => request<{ event: EventItem }>('/events', { method: 'POST', body }),
  updateEvent: (id: string, body: Partial<EventInput>) =>
    request<{ event: EventItem }>(`/events/${id}`, { method: 'PUT', body }),
  deleteEvent: (id: string) => request<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) =>
    request<{ event: EventItem }>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

  bookTickets: (eventId: string, tickets: number) =>
    request<{ booking: Booking }>(`/events/${eventId}/book`, { method: 'POST', body: { tickets } }),
  myBookings: () => request<{ bookings: Booking[] }>('/bookings/me'),
  cancelBooking: (id: string) => request<{ booking: Booking }>(`/bookings/${id}/cancel`, { method: 'POST' }),
};
