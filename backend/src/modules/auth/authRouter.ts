import { Router } from 'express';
import { validateBody } from '../../middleware/validate.js';
import type { AuthController } from './authController.js';
import { loginSchema, registerSchema } from './authSchemas.js';

/**
 * Mounts /api/auth endpoints with strict Zod validation.
 */
export function createAuthRouter(controller: AuthController): Router {
  const router = Router();
  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), controller.login);
  return router;
}
