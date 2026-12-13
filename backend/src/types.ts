export type Role = 'user' | 'admin';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export type BookingStatus = 'confirmed' | 'cancelled';

/** Returns the current time; injected so tests can control it. */
export type Clock = () => Date;

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface Event {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  description: string;
  date: string;
  price: number;
  seatsAvailable: number;
}

export type NewEvent = Omit<Event, 'id'>;

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEvent extends Booking {
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'date' | 'price'>;
}

export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

/** The authenticated caller, as decoded from the JWT. */
export interface AuthUser {
  id: number;
  role: Role;
}
