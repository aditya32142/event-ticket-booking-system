import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middleware/validate.js';
import type { AuthController } from './authController.js';
import {
  demoLoginSchema,
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from './authSchemas.js';

/**
 * Mounts /api/auth endpoints with strict Zod validation.
 */
export function createAuthRouter(
  controller: AuthController,
  authenticate?: RequestHandler,
): Router {
  const router = Router();
  router.get('/config', controller.config);
  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), controller.login);
  router.post('/demo', validateBody(demoLoginSchema), controller.demo);
  router.post('/google', validateBody(googleLoginSchema), controller.google);
  router.post(
    '/forgot-password',
    validateBody(forgotPasswordSchema),
    controller.forgotPassword,
  );
  router.post('/reset-password', validateBody(resetPasswordSchema), controller.resetPassword);
  if (authenticate) {
    router.get('/me', authenticate, controller.me);
    router.patch(
      '/profile',
      authenticate,
      validateBody(updateProfileSchema),
      controller.updateProfile,
    );
  }
  return router;
}
