import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/auth.js';

/**
 * Events router stub wired with auth middleware for Slice S3; returns 501 until S4-S7.
 */
export function createEventsRouterStub(authenticate: RequestHandler): Router {
  const router = Router();
  router.use(authenticate);

  router.post('/', authorize('admin'), (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Create event stub' } });
  });
  router.get('/', (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'List events stub' } });
  });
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
