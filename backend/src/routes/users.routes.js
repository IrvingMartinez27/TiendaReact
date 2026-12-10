import { Router } from 'express';
import { createUsersController } from '../controllers/users.controller.js';
import {
  createAuthenticateMiddleware,
  requireRole,
} from '../middlewares/auth.middleware.js';

export const createUsersRouter = ({ userRepository, jwtSecret } = {}) => {
  const router = Router();
  const authenticate = createAuthenticateMiddleware({ jwtSecret });
  const controller = createUsersController({ userRepository });

  // RF-12: todos los endpoints de /api/users son exclusivos para administrador (403 para cajero)
  router.use(authenticate, requireRole(['admin']));

  router.get('/', controller.index);
  router.get('/:id', controller.show);
  router.post('/', controller.store);
  router.put('/:id', controller.update);
  router.patch('/:id', controller.update);
  router.patch('/:id/status', controller.toggleStatus);
  router.delete('/:id', controller.deactivate);

  return router;
};

export default createUsersRouter();
