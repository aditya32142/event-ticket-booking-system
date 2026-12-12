import type { Request, Response } from 'express';
import type { AuthenticatedUser } from '../../middleware/auth.js';
import type { BookTicketsInput, ValidateTicketInput } from './bookingSchemas.js';
import type { BookingService } from './bookingService.js';

/**
 * HTTP controller for booking, PDF ticket download, and QR check-in validation endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const { id: eventId } = res.locals.params as { id: string };
    const input = res.locals.body as BookTicketsInput;

    const booking = input.selections
      ? await this.bookingService.bookAssignedSeats(user.id, eventId, input.selections)
      : await this.bookingService.book(user.id, eventId, input.tickets!, input.attendees);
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

  downloadPdf = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const { id: bookingId } = res.locals.params as { id: string };
    const { filename, buffer } = await this.bookingService.generateTicketPdf(
      user.id,
      user.role,
      bookingId,
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(buffer);
  };

  validateTicket = async (_req: Request, res: Response): Promise<void> => {
    const { ticketCode } = res.locals.body as ValidateTicketInput;
    const result = await this.bookingService.validateTicket(ticketCode);
    res.status(200).json({ data: result });
  };

  getPublicPass = async (req: Request, res: Response): Promise<void> => {
    const ticketCode = String(req.params.ticketCode ?? '');
    const pass = await this.bookingService.getPublicPass(ticketCode);
    res.status(200).json({ data: pass });
  };
}
