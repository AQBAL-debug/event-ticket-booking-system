import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from './EventCard';
import type { EventItem } from '../types';

const NOW = new Date('2030-01-01T10:00:00.000Z');

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 7,
  code: 'ROCK',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  description: 'Loud guitars.',
  date: '2030-06-01T19:00:00.000Z',
  price: 49.99,
  seatsAvailable: 25,
  ...overrides,
});

describe('EventCard', () => {
  it('shows the event details', () => {
    render(<EventCard event={event()} now={NOW} onBook={() => {}} />);
    expect(screen.getByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('$49.99')).toBeInTheDocument();
    expect(screen.getByText(/25 seats left/)).toBeInTheDocument();
  });

  it('calls onBook when Book is clicked', async () => {
    const onBook = vi.fn();
    render(<EventCard event={event()} now={NOW} onBook={onBook} />);
    await userEvent.click(screen.getByRole('button', { name: 'Book Rock Night' }));
    expect(onBook).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }));
  });

  it('disables Book when the event is sold out', () => {
    render(<EventCard event={event({ seatsAvailable: 0 })} now={NOW} onBook={() => {}} />);
    const button = screen.getByRole('button', { name: /sold out/i });
    expect(button).toBeDisabled();
  });

  it('disables Book when the event has already started', () => {
    render(<EventCard event={event({ date: '2029-12-31T20:00:00.000Z' })} now={NOW} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: /already started/i })).toBeDisabled();
  });
});
