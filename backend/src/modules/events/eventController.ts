import type { Request, Response } from 'express';
import { CloudinaryService } from '../../services/cloudinaryService.js';
import type {
  AddSeatsInput,
  ConfigureSeatLayoutInput,
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
  UpdateSeatsStatusInput,
  UploadEventImageInput,
} from './eventSchemas.js';
import type { EventService } from './eventService.js';

/**
 * HTTP controller for event endpoints.
 */
export class EventController {
  constructor(
    private readonly eventService: EventService,
    private readonly cloudinaryService: CloudinaryService = new CloudinaryService(),
  ) {}

  uploadImage = async (_req: Request, res: Response): Promise<void> => {
    const { dataUrl, existingUrl } = res.locals.body as UploadEventImageInput;
    const result = await this.cloudinaryService.uploadEventImage(dataUrl, { existingUrl });
    res.status(200).json({ data: result });
  };

  create = async (_req: Request, res: Response): Promise<void> => {
    const input = res.locals.body as CreateEventInput;
    const created = await this.eventService.createEvent(input);
    res.status(201).json({ data: created });
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listUpcoming();
    res.status(200).json({ data: events });
  };

  search = async (_req: Request, res: Response): Promise<void> => {
    const query = res.locals.query as SearchEventsQuery;
    const events = await this.eventService.searchEvents(query);
    res.status(200).json({ data: events });
  };

  update = async (_req: Request, res: Response): Promise<void> => {
    const { id } = res.locals.params as { id: string };
    const input = res.locals.body as UpdateEventInput;
    const updated = await this.eventService.updateEvent(id, input);
    res.status(200).json({ data: updated });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const { id } = res.locals.params as { id: string };
    const confirmCancelledCleanup = req.query.confirmCancelledCleanup === 'true';
    await this.eventService.deleteEvent(id, { confirmCancelledCleanup });
    res.status(204).send();
  };

  addSeats = async (_req: Request, res: Response): Promise<void> => {
    const { id } = res.locals.params as { id: string };
    const { seats } = res.locals.body as AddSeatsInput;
    const updated = await this.eventService.addSeats(id, seats);
    res.status(200).json({ data: updated });
  };

  getSeats = async (_req: Request, res: Response): Promise<void> => {
    const { id } = res.locals.params as { id: string };
    const payload = await this.eventService.getEventSeats(id);
    res.status(200).json({ data: payload });
  };

  configureSeatLayout = async (_req: Request, res: Response): Promise<void> => {
    const { id } = res.locals.params as { id: string };
    const input = res.locals.body as ConfigureSeatLayoutInput;
    const payload = await this.eventService.configureSeatLayout(id, input);
    res.status(200).json({ data: payload });
  };

  updateSeatsStatus = async (_req: Request, res: Response): Promise<void> => {
    const { id } = res.locals.params as { id: string };
    const input = res.locals.body as UpdateSeatsStatusInput;
    const payload = await this.eventService.updateSeatsStatus(id, input);
    res.status(200).json({ data: payload });
  };
}
