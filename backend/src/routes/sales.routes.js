import { Router } from 'express';
import { createSalesController } from '../controllers/sales.controller.js';
import { createAuthenticateMiddleware, requireRole } from '../middlewares/auth.middleware.js';

export const createSalesRouter = ({ repository, jwtSecret } = {}) => {
  const router = Router();
  const authenticate = createAuthenticateMiddleware({ jwtSecret });
  const controller = createSalesController({ repository });

  // RF-3 / RF-4: admin y cajero pueden cobrar y consultar ventas.
  router.use(authenticate, requireRole(['admin', 'cajero']));

  router.get('/', controller.list);
  router.get('/:id', controller.detail);
  router.post('/', controller.create);

  return router;
};

export default createSalesRouter();
