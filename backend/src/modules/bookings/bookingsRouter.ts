import { Router, type RequestHandler } from 'express';
import { validateParams } from '../../middleware/validate.js';
import type { BookingController } from './bookingController.js';
import { bookingIdParamSchema } from './bookingSchemas.js';

/**
 * Mounts /api/bookings endpoints with JWT authentication.
 */
export function createBookingsRouter(
  authenticate: RequestHandler,
  controller: BookingController,
): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/me', controller.listMine);
  router.post('/:id/cancel', validateParams(bookingIdParamSchema), controller.cancel);

  return router;
}
