import { Router } from 'express';
import authRoutes, { createAuthRouter } from './auth.routes.js';
import healthRoutes from './health.routes.js';
import usersRoutes, { createUsersRouter } from './users.routes.js';

export const createApiRouter = ({ authOptions, usersOptions } = {}) => {
  const router = Router();

  router.use('/health', healthRoutes);
  router.use('/auth', authOptions ? createAuthRouter(authOptions) : authRoutes);
  router.use('/users', usersOptions ? createUsersRouter(usersOptions) : usersRoutes);

  return router;
};

export default createApiRouter();
