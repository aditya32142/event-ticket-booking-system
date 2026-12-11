import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import type { EventController } from './eventController.js';
import { createEventSchema } from './eventSchemas.js';

/**
 * Mounts /api/events endpoints with JWT authentication and admin role guards.
 * Search, update, delete, book, and add-seats remain stubbed until Slices S5-S7.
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
  router.put('/:id', authorize('admin'), (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Update event stub' } });
  });
  router.delete('/:id', authorize('admin'), (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Delete event stub' } });
  });
  router.post('/:id/book', (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Book event stub' } });
  });
  router.post('/:id/add-seats', authorize('admin'), (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Add seats stub' } });
  });

  return router;
}
