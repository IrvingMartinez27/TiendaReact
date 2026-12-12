import { Router } from 'express';
import authRoutes, { createAuthRouter } from './auth.routes.js';
import dashboardRoutes, { createDashboardRouter } from './dashboard.routes.js';
import healthRoutes from './health.routes.js';
import productsRoutes, { createProductsRouter } from './products.routes.js';
import salesRoutes, { createSalesRouter } from './sales.routes.js';
import usersRoutes, { createUsersRouter } from './users.routes.js';

export const createApiRouter = ({
  authOptions,
  usersOptions,
  dashboardOptions,
  salesOptions,
  productsOptions,
} = {}) => {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/auth', authOptions ? createAuthRouter(authOptions) : authRoutes);
  router.use('/users', usersOptions ? createUsersRouter(usersOptions) : usersRoutes);
  router.use('/sales', salesOptions ? createSalesRouter(salesOptions) : salesRoutes);
  router.use(
    '/products',
    productsOptions ? createProductsRouter(productsOptions) : productsRoutes
  );
  router.use(
    '/dashboard',
    dashboardOptions ? createDashboardRouter(dashboardOptions) : dashboardRoutes
  );

  return router;
};

export default createApiRouter();
