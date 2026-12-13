import { Router } from 'express';
import { currentUser, requireAdmin } from '../middleware/auth';
import type { BookingService } from '../services/bookingService';
import type { EventService } from '../services/eventService';
import {
  addSeatsSchema,
  bookingSchema,
  eventSchema,
  eventUpdateSchema,
  parse,
  parseId,
  searchSchema,
} from '../validation/schemas';

/** /api/events — every route expects `authenticate` to have run already. */
export function eventRoutes(events: EventService, bookings: BookingService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json(events.listUpcoming());
  });

  // Declared before "/:id" so "search" is not read as an id.
  router.get('/search', (req, res) => {
    res.json(events.search(parse(searchSchema, req.query)));
  });

  router.get('/:id', (req, res) => {
    res.json(events.get(parseId(req.params.id)));
  });

  router.post('/', requireAdmin, (req, res) => {
    res.status(201).json(events.create(parse(eventSchema, req.body)));
  });

  router.put('/:id', requireAdmin, (req, res) => {
    const id = parseId(req.params.id);
    res.json(events.update(id, parse(eventUpdateSchema, req.body)));
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    events.delete(parseId(req.params.id));
    res.status(204).end();
  });

  router.post('/:id/book', (req, res) => {
    const { tickets } = parse(bookingSchema, req.body);
    res.status(201).json(bookings.book(currentUser(req).id, parseId(req.params.id), tickets));
  });

  router.post('/:id/add-seats', requireAdmin, (req, res) => {
    const { seats } = parse(addSeatsSchema, req.body);
    res.json(events.addSeats(parseId(req.params.id), seats));
  });

  return router;
}
