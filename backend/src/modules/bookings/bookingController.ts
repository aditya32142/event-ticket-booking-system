import type { Request, Response } from 'express';
import type { AuthenticatedUser } from '../../middleware/auth.js';
import type { BookTicketsInput } from './bookingSchemas.js';
import type { BookingService } from './bookingService.js';

/**
 * HTTP controller for booking endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const { id: eventId } = res.locals.params as { id: string };
    const { tickets } = res.locals.body as BookTicketsInput;

    const booking = await this.bookingService.book(user.id, eventId, tickets);
    res.status(201).json({ data: booking });
  };

  cancel = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const { id: bookingId } = res.locals.params as { id: string };

    const cancelled = await this.bookingService.cancel(user.id, bookingId);
    res.status(200).json({ data: cancelled });
  };

  listMine = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const bookings = await this.bookingService.listMyBookings(user.id);
    res.status(200).json({ data: bookings });
  };
}
