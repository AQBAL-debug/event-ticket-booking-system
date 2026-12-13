export type Role = 'user' | 'admin';

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  description: string;
  date: string;
  price: number;
  seatsAvailable: number;
}

export type EventInput = Omit<EventItem, 'id'>;

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'confirmed' | 'cancelled';
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'date' | 'price'>;
}

export interface SearchFilters {
  name?: string;
  venue?: string;
  category?: Category | '';
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}
