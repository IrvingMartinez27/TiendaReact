import { Router } from 'express';
import { createProviderController } from '../controllers/provider.controller.js';
import {
  createAuthenticateMiddleware,
  requireRole,
} from '../middlewares/auth.middleware.js';

export const createProviderRouter = ({ providerRepository, jwtSecret } = {}) => {
  const router = Router();
  const authenticate = createAuthenticateMiddleware({ jwtSecret });
  const controller = createProviderController({ providerRepository });

  router.use(authenticate, requireRole(['admin']));

  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);

  return router;
};

export default createProviderRouter();
