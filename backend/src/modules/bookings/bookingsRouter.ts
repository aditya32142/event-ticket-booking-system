import { Router, type RequestHandler } from 'express';
import { validateParams } from '../../middleware/validate.js';
import type { BookingController } from './bookingController.js';
import { bookingIdParamSchema } from './bookingSchemas.js';

/**
 * Mounts /api/bookings endpoints with JWT authentication.
 * GET /me remains stubbed until Slice S9.
 */
export function createBookingsRouter(
  authenticate: RequestHandler,
  controller: BookingController,
): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/me', (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'My bookings stub' } });
  });
  router.post('/:id/cancel', validateParams(bookingIdParamSchema), controller.cancel);

  return router;
}
