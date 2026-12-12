export type Role = 'USER' | 'ADMIN';

export const CATEGORIES = ['CONCERT', 'CONFERENCE', 'FESTIVAL', 'COMEDY', 'SPORTS', 'THEATRE'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  subtitle: string | null;
  category: Category;
  startsAt: string;
  price: number;
  seatsAvailable: number;
  venue: string;
  city: string;
  imageUrl: string | null;
  description: string | null;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  event: EventItem;
}
