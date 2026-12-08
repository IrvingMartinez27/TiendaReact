import { Router } from 'express';
import authRoutes, { createAuthRouter } from './auth.routes.js';
import healthRoutes from './health.routes.js';

export const createApiRouter = ({ authOptions } = {}) => {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/auth', authOptions ? createAuthRouter(authOptions) : authRoutes);

  return router;
};

export default createApiRouter();
