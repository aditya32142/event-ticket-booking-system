import { z } from 'zod';
import { MAX_SEAT_SANITY_BOUND } from '../events/eventSchemas.js';

const PHONE_FORMAT_RE = /^\+?[0-9][0-9\s\-().]{6,20}$/;

const attendeeSchema = z
  .object({
    attendeeName: z
      .string({ required_error: 'Attendee full name is required' })
      .trim()
      .min(1, 'Attendee full name is required')
      .max(100, 'Attendee name must be at most 100 characters'),
    attendeeEmail: z
      .string({ required_error: 'Attendee email is required' })
      .trim()
      .toLowerCase()
      .email('Enter a valid attendee email address')
      .max(255, 'Attendee email must be at most 255 characters'),
    attendeePhone: z
      .union([z.null(), z.string()])
      .optional()
      .transform((val) => {
        if (val === undefined || val === null) return null;
        const trimmed = val.trim();
        return trimmed === '' ? null : trimmed;
      })
      .refine(
        (val) => {
          if (val === null) return true;
          if (!PHONE_FORMAT_RE.test(val)) return false;
          const digits = val.replace(/\D/g, '');
          return digits.length >= 7 && digits.length <= 15;
        },
        { message: 'Enter a valid phone number (7–15 digits, optional +country code)' },
      ),
  })
  .strict();

export const seatSelectionSchema = attendeeSchema.extend({
  seatId: z.string({ required_error: 'Seat ID is required' }).uuid('Seat ID must be a valid UUID'),
});

export const bookTicketsSchema = z
  .object({
    tickets: z
      .number({
        invalid_type_error: 'Tickets must be a whole number',
      })
      .int('Tickets must be a whole number')
      .min(1, 'Tickets must be at least 1')
      .max(MAX_SEAT_SANITY_BOUND, `Tickets must not exceed ${MAX_SEAT_SANITY_BOUND}`)
      .optional(),
    attendees: z.array(attendeeSchema).min(1).max(50).optional(),
    selections: z.array(seatSelectionSchema).min(1, 'Select at least 1 seat').max(50).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.selections && data.tickets !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['selections'],
        message: 'Provide either seat selections or ticket count, not both',
      });
      return;
    }
    if (!data.selections && data.tickets === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['tickets'],
        message: 'Ticket count or seat selections are required',
      });
      return;
    }
    if (data.selections) {
      const seen = new Set<string>();
      for (let i = 0; i < data.selections.length; i += 1) {
        const sid = data.selections[i]!.seatId;
        if (seen.has(sid)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['selections', i, 'seatId'],
            message: 'Duplicate seat selected',
          });
        }
        seen.add(sid);
      }
    }
    if (data.tickets !== undefined && data.attendees && data.attendees.length !== data.tickets) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['attendees'],
        message: 'Provide attendee details for every ticket requested',
      });
    }
  });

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

export type AttendeeInput = z.infer<typeof attendeeSchema>;
export type SeatSelectionInput = z.infer<typeof seatSelectionSchema>;
export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type ValidateTicketInput = z.infer<typeof validateTicketSchema>;
