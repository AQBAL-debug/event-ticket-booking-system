import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookDialog } from './BookDialog';
import { api, ApiError } from '../api/client';
import type { EventItem } from '../types';

const event: EventItem = {
  id: 3,
  code: 'JAZZ',
  name: 'Jazz Evening',
  venue: 'Blue Hall',
  category: 'concert',
  description: '',
  date: '2099-03-10T19:00:00.000Z',
  price: 30,
  seatsAvailable: 4,
};

describe('BookDialog', () => {
  afterEach(() => vi.restoreAllMocks());

  it('offers 1 to seats-available tickets and updates the total', async () => {
    render(<BookDialog event={event} onClose={() => {}} onBooked={() => {}} />);

    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('$30.00');

    await userEvent.click(screen.getByRole('radio', { name: '3' }));
    expect(screen.getByTestId('booking-total')).toHaveTextContent('$90.00');
  });

  it('books the chosen number of tickets', async () => {
    const book = vi.spyOn(api, 'bookEvent').mockResolvedValue({} as never);
    const onBooked = vi.fn();
    render(<BookDialog event={event} onClose={() => {}} onBooked={onBooked} />);

    await userEvent.click(screen.getByRole('radio', { name: '2' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm 2 tickets' }));

    expect(book).toHaveBeenCalledWith(3, 2);
    expect(onBooked).toHaveBeenCalledWith(event, 2);
  });

  it("shows the API's error message when booking fails", async () => {
    vi.spyOn(api, 'bookEvent').mockRejectedValue(new ApiError('Only 1 seat available', 400));
    render(<BookDialog event={event} onClose={() => {}} onBooked={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: /confirm/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat available');
  });

  it('renders nothing without an event', () => {
    const { container } = render(<BookDialog event={null} onClose={() => {}} onBooked={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
