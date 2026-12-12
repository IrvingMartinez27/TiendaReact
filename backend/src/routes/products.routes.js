import { Router } from 'express';
import { createProductsController } from '../controllers/products.controller.js';
import { createAuthenticateMiddleware, requireRole } from '../middlewares/auth.middleware.js';

/**
 * Búsqueda de productos para el POS (RF-3).
 * El CRUD completo de inventario se integra desde E3 sin cambiar esta ruta.
 */
export const createProductsRouter = ({ repository, jwtSecret } = {}) => {
  const router = Router();
  const authenticate = createAuthenticateMiddleware({ jwtSecret });
  const controller = createProductsController({ repository });

  router.get('/search', authenticate, requireRole(['admin', 'cajero']), controller.search);

  return router;
};

export default createProductsRouter();
