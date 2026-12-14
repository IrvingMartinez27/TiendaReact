import { Router } from 'express';
import { createDebtorsController } from '../controllers/debtors.controller.js';
import { createAuthenticateMiddleware, requireRole } from '../middlewares/auth.middleware.js';

export const createDebtorsRouter = ({ debtorRepository, jwtSecret } = {}) => {
  const router = Router();
  const authenticate = createAuthenticateMiddleware({ jwtSecret });
  const controller = createDebtorsController({ debtorRepository });

  // RF-6: admin y cajero pueden registrar y liquidar deudores.
  router.use(authenticate, requireRole(['admin', 'cajero']));

  router.get('/', controller.list);
  router.post('/', controller.create);
  router.patch('/:id/pay', controller.pay);

  return router;
};

export default createDebtorsRouter();
