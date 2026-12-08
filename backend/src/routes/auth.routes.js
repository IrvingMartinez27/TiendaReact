import { Router } from 'express';
import { createAuthController } from '../controllers/auth.controller.js';
import {
  createAuthenticateMiddleware,
  requireRole,
} from '../middlewares/auth.middleware.js';
import { loginRateLimiter } from '../middlewares/loginRateLimiter.js';

export const createAuthRouter = ({
  rateLimiter = loginRateLimiter,
  userRepository,
  jwtSecret,
  jwtExpiresIn,
} = {}) => {
  const router = Router();
  const authenticate = createAuthenticateMiddleware({ jwtSecret });
  const controller = createAuthController({
    rateLimiter,
    userRepository,
    jwtSecret,
    jwtExpiresIn,
  });

  router.post('/login', rateLimiter.middleware, controller.login);
  router.get('/me', authenticate, controller.me);
  router.post('/logout', authenticate, controller.logout);
  router.get('/admin-check', authenticate, requireRole(['admin']), controller.verifyAdminAccess);

  return router;
};

export default createAuthRouter();
