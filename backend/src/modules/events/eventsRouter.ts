import express, { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate.js';
import type { BookingController } from '../bookings/bookingController.js';
import { bookTicketsSchema } from '../bookings/bookingSchemas.js';
import type { FollowController } from '../follows/followController.js';
import type { EventController } from './eventController.js';
import {
  addSeatsSchema,
  configureSeatLayoutSchema,
  createEventSchema,
  eventIdParamSchema,
  searchEventsQuerySchema,
  updateEventSchema,
  updateSeatsStatusSchema,
  uploadEventImageSchema,
} from './eventSchemas.js';

/**
 * Mounts /api/events endpoints with JWT authentication and admin role guards.
 */
export function createEventsRouter(
  authenticate: RequestHandler,
  controller: EventController,
  bookingController: BookingController,
  followController?: FollowController,
): Router {
  const router = Router();
  router.use(authenticate);

  router.post(
    '/upload-image',
    express.json({ limit: '7mb' }),
    authorize('admin'),
    validateBody(uploadEventImageSchema),
    controller.uploadImage,
  );
  router.post('/', authorize('admin'), validateBody(createEventSchema), controller.create);
  router.get('/', controller.listUpcoming);
  router.get('/search', validateQuery(searchEventsQuerySchema), controller.search);
  router.put(
    '/:id',
    authorize('admin'),
    validateParams(eventIdParamSchema),
    validateBody(updateEventSchema),
    controller.update,
  );
  router.delete(
    '/:id',
    authorize('admin'),
    validateParams(eventIdParamSchema),
    controller.remove,
  );
  router.post(
    '/:id/book',
    validateParams(eventIdParamSchema),
    validateBody(bookTicketsSchema),
    bookingController.book,
  );
  router.post(
    '/:id/add-seats',
    authorize('admin'),
    validateParams(eventIdParamSchema),
    validateBody(addSeatsSchema),
    controller.addSeats,
  );

  router.get('/:id/seats', validateParams(eventIdParamSchema), controller.getSeats);
  router.put(
    '/:id/seat-layout',
    authorize('admin'),
    validateParams(eventIdParamSchema),
    validateBody(configureSeatLayoutSchema),
    controller.configureSeatLayout,
  );
  router.patch(
    '/:id/seats/status',
    authorize('admin'),
    validateParams(eventIdParamSchema),
    validateBody(updateSeatsStatusSchema),
    controller.updateSeatsStatus,
  );

  if (followController) {
    router.post('/:id/follow', validateParams(eventIdParamSchema), followController.followEvent);
    router.delete('/:id/follow', validateParams(eventIdParamSchema), followController.unfollowEvent);
  }

  return router;
}
