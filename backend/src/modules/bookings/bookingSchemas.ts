import { z } from 'zod';
import { MAX_SEAT_SANITY_BOUND } from '../events/eventSchemas.js';

export const bookTicketsSchema = z
  .object({
    tickets: z
      .number({
        required_error: 'Ticket count is required',
        invalid_type_error: 'Tickets must be a whole number',
      })
      .int('Tickets must be a whole number')
      .min(1, 'Tickets must be at least 1')
      .max(MAX_SEAT_SANITY_BOUND, `Tickets must not exceed ${MAX_SEAT_SANITY_BOUND}`),
  })
  .strict();

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Booking ID must be a valid UUID'),
});

export const validateTicketSchema = z
  .object({
    ticketCode: z
      .string({ required_error: 'Ticket code is required' })
      .trim()
      .min(1, 'Ticket code is required')
      .max(512, 'Ticket code is too long'),
  })
  .strict();

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type ValidateTicketInput = z.infer<typeof validateTicketSchema>;
