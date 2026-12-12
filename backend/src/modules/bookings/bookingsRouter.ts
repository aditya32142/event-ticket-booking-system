import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/auth.js';
import { validateBody, validateParams } from '../../middleware/validate.js';
import type { BookingController } from './bookingController.js';
import { bookingIdParamSchema, validateTicketSchema } from './bookingSchemas.js';

/**
 * Mounts /api/bookings endpoints with JWT authentication and admin validation guard.
 */
export function createBookingsRouter(
  authenticate: RequestHandler,
  controller: BookingController,
): Router {
  const router = Router();
  router.get('/pass/:ticketCode', controller.getPublicPass);
  router.use(authenticate);

  router.get('/me', controller.listMine);
  router.post(
    '/validate-ticket',
    authorize('admin'),
    validateBody(validateTicketSchema),
    controller.validateTicket,
  );
  router.get('/:id/ticket.pdf', validateParams(bookingIdParamSchema), controller.downloadPdf);
  router.post('/:id/cancel', validateParams(bookingIdParamSchema), controller.cancel);

  return router;
}
