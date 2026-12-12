import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/auth.js';
import type { AdminController } from './adminController.js';

/**
 * Mounts /api/admin endpoints restricted strictly to admin callers.
 */
export function createAdminRouter(
  authenticate: RequestHandler,
  controller: AdminController,
): Router {
  const router = Router();
  router.use(authenticate, authorize('admin'));

  router.get('/overview', controller.overview);
  router.get('/bookings', controller.bookings);
  router.get('/customers', controller.customers);

  return router;
}
