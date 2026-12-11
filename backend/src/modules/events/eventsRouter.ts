import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/auth.js';
import { validateBody, validateParams } from '../../middleware/validate.js';
import type { EventController } from './eventController.js';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  updateEventSchema,
} from './eventSchemas.js';

/**
 * Mounts /api/events endpoints with JWT authentication and admin role guards.
 * Search and book remain stubbed until Slices S6-S7.
 */
export function createEventsRouter(
  authenticate: RequestHandler,
  controller: EventController,
): Router {
  const router = Router();
  router.use(authenticate);

  router.post('/', authorize('admin'), validateBody(createEventSchema), controller.create);
  router.get('/', controller.listUpcoming);
  router.get('/search', (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Search events stub' } });
  });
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
  router.post('/:id/book', (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Book event stub' } });
  });
  router.post(
    '/:id/add-seats',
    authorize('admin'),
    validateParams(eventIdParamSchema),
    validateBody(addSeatsSchema),
    controller.addSeats,
  );

  return router;
}
