import { Router } from 'express';
import { validateBody } from '../../middleware/validate.js';
import type { AuthController } from './authController.js';
import {
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from './authSchemas.js';

/**
 * Mounts /api/auth endpoints with strict Zod validation.
 */
export function createAuthRouter(controller: AuthController): Router {
  const router = Router();
  router.get('/config', controller.config);
  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), controller.login);
  router.post('/google', validateBody(googleLoginSchema), controller.google);
  router.post(
    '/forgot-password',
    validateBody(forgotPasswordSchema),
    controller.forgotPassword,
  );
  router.post('/reset-password', validateBody(resetPasswordSchema), controller.resetPassword);
  return router;
}
