import { Router } from 'express';
import authRoutes, { createAuthRouter } from './auth.routes.js';
import dashboardRoutes, { createDashboardRouter } from './dashboard.routes.js';
import healthRoutes from './health.routes.js';

export const createApiRouter = ({ authOptions, dashboardOptions } = {}) => {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/auth', authOptions ? createAuthRouter(authOptions) : authRoutes);
  router.use(
    '/dashboard',
    dashboardOptions ? createDashboardRouter(dashboardOptions) : dashboardRoutes
  );

  return router;
};

export default createApiRouter();
