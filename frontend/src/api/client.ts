import type { Booking, EventInput, EventItem, SearchFilters, User } from '../types';

const BASE_URL = (import.meta.env.VITE_API_URL ?? '') + '/api';
const TOKEN_KEY = 'stubs.token';

/** An API failure carrying the server's message and HTTP status. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Called when the API says the session is no longer valid. */
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(BASE_URL + path, {
    method: options.method ?? 'GET',
    headers: {
      ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(data.error ?? `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

interface AuthResponse {
  token: string;
  user: User;
}

const toQuery = (filters: SearchFilters) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  return params.toString();
};

export const api = {
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: { name, email, password } }),
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }),

  listEvents: () => request<EventItem[]>('/events'),
  searchEvents: (filters: SearchFilters) => request<EventItem[]>(`/events/search?${toQuery(filters)}`),
  createEvent: (input: EventInput) => request<EventItem>('/events', { method: 'POST', body: input }),
  updateEvent: (id: number, input: Partial<EventInput>) =>
    request<EventItem>(`/events/${id}`, { method: 'PUT', body: input }),
  deleteEvent: (id: number) => request<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) =>
    request<EventItem>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

  bookEvent: (id: number, tickets: number) =>
    request<Booking>(`/events/${id}/book`, { method: 'POST', body: { tickets } }),
  myBookings: () => request<Booking[]>('/bookings/me'),
  cancelBooking: (id: number) => request<Booking>(`/bookings/${id}/cancel`, { method: 'POST' }),
};
