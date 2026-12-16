import { Router } from 'express';
import authRoutes, { createAuthRouter } from './auth.routes.js';
import categoryRoutes, { createCategoryRouter } from './category.routes.js';
import dashboardRoutes, { createDashboardRouter } from './dashboard.routes.js';
import debtorsRoutes, { createDebtorsRouter } from './debtors.routes.js';
import healthRoutes from './health.routes.js';
import productsRoutes, { createProductsRouter } from './products.routes.js';
import providerRoutes, { createProviderRouter } from './provider.routes.js';
import salesRoutes, { createSalesRouter } from './sales.routes.js';
import shiftClosureRoutes, { createShiftClosureRouter } from './shiftClosure.routes.js';
import usersRoutes, { createUsersRouter } from './users.routes.js';

export const createApiRouter = ({
  authOptions,
  usersOptions,
  dashboardOptions,
  categoryOptions,
  providerOptions,
  productOptions,
  productsOptions,
  salesOptions,
  debtorsOptions,
  shiftClosuresOptions,
} = {}) => {
  const router = Router();
  const sharedJwtSecret = authOptions?.jwtSecret;
  const resolvedProductOptions = productOptions || productsOptions;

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
    resolvedProductOptions || sharedJwtSecret
      ? createProductsRouter({ jwtSecret: sharedJwtSecret, ...resolvedProductOptions })
      : productsRoutes
  );
  router.use(
    '/sales',
    salesOptions || sharedJwtSecret
      ? createSalesRouter({ jwtSecret: sharedJwtSecret, ...salesOptions })
      : salesRoutes
  );
  router.use(
    '/debtors',
    debtorsOptions || sharedJwtSecret
      ? createDebtorsRouter({ jwtSecret: sharedJwtSecret, ...debtorsOptions })
      : debtorsRoutes
  );
  router.use(
    '/shift-closures',
    shiftClosuresOptions || sharedJwtSecret
      ? createShiftClosureRouter({ jwtSecret: sharedJwtSecret, ...shiftClosuresOptions })
      : shiftClosureRoutes
  );

  return router;
};

export default createApiRouter();
