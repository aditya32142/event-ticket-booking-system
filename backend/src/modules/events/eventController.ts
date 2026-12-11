import type { Request, Response } from 'express';
import type { CreateEventInput } from './eventSchemas.js';
import type { EventService } from './eventService.js';

/**
 * HTTP controller for event endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (_req: Request, res: Response): Promise<void> => {
    const input = res.locals.body as CreateEventInput;
    const created = await this.eventService.createEvent(input);
    res.status(201).json({ data: created });
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listUpcoming();
    res.status(200).json({ data: events });
  };
}
