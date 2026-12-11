import { z } from 'zod';

/**
 * Event request validation schemas stub; rejects until GREEN implementation.
 */
export const createEventSchema = z.never();
export const updateEventSchema = z.never();
export const addSeatsSchema = z.never();
export const eventIdParamSchema = z.object({ id: z.string().uuid() });
