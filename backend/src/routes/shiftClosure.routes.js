import { Router } from 'express';
import { createShiftClosureController } from '../controllers/shiftClosure.controller.js';
import { createAuthenticateMiddleware, requireRole } from '../middlewares/auth.middleware.js';
import { predictShiftSales } from '../services/shiftPrediction.service.js';

export const createShiftClosureRouter = ({
  repository,
  predictNextDay = predictShiftSales,
  now,
  jwtSecret,
} = {}) => {
  const router = Router();
  const authenticate = createAuthenticateMiddleware({ jwtSecret });
  const controller = createShiftClosureController({ repository, predictNextDay, now });

  // RF-10: el corte de turno es exclusivo del administrador (403 para cajero).
  router.use(authenticate, requireRole(['admin']));

  router.get('/preview', controller.preview);
  router.post('/', controller.close);

  return router;
};

export default createShiftClosureRouter();
