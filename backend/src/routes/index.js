import { Router } from 'express';
import authRoutes, { createAuthRouter } from './auth.routes.js';
import categoryRoutes, { createCategoryRouter } from './category.routes.js';
import dashboardRoutes, { createDashboardRouter } from './dashboard.routes.js';
import healthRoutes from './health.routes.js';
import productsRoutes, { createProductsRouter } from './products.routes.js';
import providerRoutes, { createProviderRouter } from './provider.routes.js';
import usersRoutes, { createUsersRouter } from './users.routes.js';

export const createApiRouter = ({
  authOptions,
  usersOptions,
  dashboardOptions,
  categoryOptions,
  providerOptions,
  productOptions,
} = {}) => {
  const router = Router();
  const sharedJwtSecret = authOptions?.jwtSecret;

  router.use('/health', healthRoutes);
  router.use('/auth', authOptions ? createAuthRouter(authOptions) : authRoutes);
  router.use('/users', usersOptions ? createUsersRouter(usersOptions) : usersRoutes);
  router.use(
    '/dashboard',
    dashboardOptions ? createDashboardRouter(dashboardOptions) : dashboardRoutes
  );
  router.use(
    '/categories',
    categoryOptions || sharedJwtSecret
      ? createCategoryRouter({ jwtSecret: sharedJwtSecret, ...categoryOptions })
      : categoryRoutes
  );
  router.use(
    '/providers',
    providerOptions || sharedJwtSecret
      ? createProviderRouter({ jwtSecret: sharedJwtSecret, ...providerOptions })
      : providerRoutes
  );
  router.use(
    '/products',
    productOptions || sharedJwtSecret
      ? createProductsRouter({ jwtSecret: sharedJwtSecret, ...productOptions })
      : productsRoutes
  );

  return router;
};

export default createApiRouter();
