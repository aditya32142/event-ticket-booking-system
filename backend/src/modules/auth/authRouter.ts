import { Router } from 'express';

/**
 * Auth router stub; returns 501 until GREEN implementation.
 */
export function createAuthRouterStub(): Router {
  const router = Router();
  router.post('/register', (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Register stub' } });
  });
  router.post('/login', (_req, res) => {
    res.status(501).json({ error: { code: 'NOT_IMPLEMENTED', message: 'Login stub' } });
  });
  return router;
}
