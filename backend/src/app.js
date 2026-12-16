import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createCorsOptions } from './config/cors.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { sanitizeNoSql } from './middlewares/sanitize.middleware.js';
import { createApiRouter } from './routes/index.js';

export { createCorsOptions };

export const createApp = ({
  corsOrigins = env.corsOrigins,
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
  registerExtraRoutes,
} = {}) => {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors(createCorsOptions(corsOrigins)));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(sanitizeNoSql);

  app.use(
    '/api',
    createApiRouter({
      authOptions,
      usersOptions,
      dashboardOptions,
      categoryOptions,
      providerOptions,
      productOptions: productOptions || productsOptions,
      salesOptions,
      debtorsOptions,
      shiftClosuresOptions,
    })
  );

  if (typeof registerExtraRoutes === 'function') {
    registerExtraRoutes(app);
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

export default createApp();
