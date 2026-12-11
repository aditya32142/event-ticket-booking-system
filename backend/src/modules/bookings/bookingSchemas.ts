import { z } from 'zod';

/**
 * Booking request schemas stub; rejects until GREEN implementation.
 */
export const bookTicketsSchema = z.never();
export const bookingIdParamSchema = z.object({ id: z.string().uuid() });
