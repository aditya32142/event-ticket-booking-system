import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/auth.js';
import { validateBody, validateParams } from '../../middleware/validate.js';
import type { CategoryController } from './categoryController.js';
import {
  categoryIdParamSchema,
  createCategorySchema,
  toggleCategoryStatusSchema,
  updateCategorySchema,
} from './categorySchemas.js';

export function createCategoriesRouter(
  authenticate: RequestHandler,
  controller: CategoryController,
): Router {
  const router = Router();

  // Public active categories for homepage, customer navbar, filters, and forms
  router.get('/', controller.listPublic);

  // Admin category management
  router.get('/admin', authenticate, authorize('admin'), controller.listAdmin);
  router.post(
    '/',
    authenticate,
    authorize('admin'),
    validateBody(createCategorySchema),
    controller.create,
  );
  router.put(
    '/:id',
    authenticate,
    authorize('admin'),
    validateParams(categoryIdParamSchema),
    validateBody(updateCategorySchema),
    controller.update,
  );
  router.patch(
    '/:id/status',
    authenticate,
    authorize('admin'),
    validateParams(categoryIdParamSchema),
    validateBody(toggleCategoryStatusSchema),
    controller.setActive,
  );
  router.delete(
    '/:id',
    authenticate,
    authorize('admin'),
    validateParams(categoryIdParamSchema),
    controller.remove,
  );

  return router;
}
