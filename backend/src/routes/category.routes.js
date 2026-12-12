import { Router } from 'express';
import { createCategoryController } from '../controllers/category.controller.js';
import {
  createAuthenticateMiddleware,
  requireRole,
} from '../middlewares/auth.middleware.js';

export const createCategoryRouter = ({ categoryRepository, jwtSecret } = {}) => {
  const router = Router();
  const authenticate = createAuthenticateMiddleware({ jwtSecret });
  const controller = createCategoryController({ categoryRepository });

  router.use(authenticate, requireRole(['admin']));

  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);

  return router;
};

export default createCategoryRouter();
