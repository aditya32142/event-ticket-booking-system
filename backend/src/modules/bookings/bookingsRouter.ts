import { Router, type RequestHandler } from 'express';

/**
 * Bookings router stub wired with auth middleware for Slice S3; returns 501 until S8-S9.
 */
export function createBookingsRouterStub(authenticate: RequestHandler): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/me', (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'My bookings stub' } });
  });
  router.post('/:id/cancel', (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Cancel booking stub' } });
  });

  return router;
}
