import { ConflictError, NotFoundError } from '../errors';
import type { EventRepository } from '../repositories/eventRepository';
import type { Clock, Event, EventSearchCriteria, NewEvent } from '../types';

/** Business rules for creating, finding and changing events. */
export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly now: Clock,
  ) {}

  listUpcoming(): Event[] {
    return this.events.search(this.now().toISOString());
  }

  search(criteria: EventSearchCriteria): Event[] {
    return this.events.search(this.now().toISOString(), criteria);
  }

  get(id: number): Event {
    const event = this.events.findById(id);
    if (!event) throw new NotFoundError(`Event ${id} not found`);
    return event;
  }

  create(input: NewEvent): Event {
    this.assertCodeIsFree(input.code);
    return this.events.create(input);
  }

  update(id: number, changes: Partial<NewEvent>): Event {
    this.get(id);
    if (changes.code !== undefined) this.assertCodeIsFree(changes.code, id);
    this.events.update(id, changes);
    return this.get(id);
  }

  delete(id: number): void {
    if (!this.events.delete(id)) throw new NotFoundError(`Event ${id} not found`);
  }

  addSeats(id: number, seats: number): Event {
    this.get(id);
    this.events.addSeats(id, seats);
    return this.get(id);
  }

  /** Event codes are unique; `exceptId` lets an event keep its own code on update. */
  private assertCodeIsFree(code: string, exceptId?: number): void {
    const existing = this.events.findByCode(code);
    if (existing && existing.id !== exceptId) {
      throw new ConflictError(`Event code "${code}" already exists`);
    }
  }
}
