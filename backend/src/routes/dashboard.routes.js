import { Router } from 'express';
import { createDashboardController } from '../controllers/dashboard.controller.js';
import { createAuthenticateMiddleware, requireRole } from '../middlewares/auth.middleware.js';

export const createDashboardRouter = ({ repository, jwtSecret, now, ai } = {}) => {
  const router = Router();
  const authenticate = createAuthenticateMiddleware({ jwtSecret });
  const controller = createDashboardController({ repository, now, ai });

  router.get('/metrics', authenticate, requireRole(['admin', 'cajero']), controller.metrics);

  router.post('/analysis', authenticate, requireRole(['admin']), controller.analysis);

  return router;
};

export default createDashboardRouter();
