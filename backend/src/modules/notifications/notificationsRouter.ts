import { Router, type RequestHandler } from 'express';
import { validateParams } from '../../middleware/validate.js';
import {
  notificationIdParamSchema,
  type NotificationController,
} from './notificationController.js';

/**
 * Mounts /api/notifications endpoints for signed-in users.
 */
export function createNotificationsRouter(
  authenticate: RequestHandler,
  controller: NotificationController,
): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/', controller.listMine);
  router.post('/read-all', controller.markAllRead);
  router.post('/:id/read', validateParams(notificationIdParamSchema), controller.markRead);

  return router;
}
