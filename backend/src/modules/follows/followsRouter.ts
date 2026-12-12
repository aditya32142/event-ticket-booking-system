import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middleware/validate.js';
import { organizerFollowSchema, type FollowController } from './followController.js';

/**
 * Mounts /api/follows endpoints for listing and following organizers.
 */
export function createFollowsRouter(
  authenticate: RequestHandler,
  controller: FollowController,
): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/', controller.listMine);
  router.post('/organizers', validateBody(organizerFollowSchema), controller.followOrganizer);
  router.delete('/organizers', validateBody(organizerFollowSchema), controller.unfollowOrganizer);

  return router;
}
