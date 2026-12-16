import { Router } from 'express';
import { createProductsController } from '../controllers/products.controller.js';
import {
  createAuthenticateMiddleware,
  requireRole,
} from '../middlewares/auth.middleware.js';

export const createProductsRouter = ({ productRepository, repository, jwtSecret } = {}) => {
  const router = Router();
  const authenticate = createAuthenticateMiddleware({ jwtSecret });
  const controller = createProductsController({ productRepository, repository });

  // Búsqueda operativa para POS (RF-3): admin y cajero, sin exponer costos
  router.get('/search', authenticate, requireRole(['admin', 'cajero']), controller.search);

  // Gestión de catálogo de inventario (RF-7): solo administrador
  router.use(authenticate, requireRole(['admin']));

  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.put('/:id', controller.update);
  router.patch('/:id/status', controller.toggleStatus);
  router.delete('/:id', controller.remove);

  return router;
};

export default createProductsRouter();
