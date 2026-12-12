import mongoose from 'mongoose';
import { AppError } from '../middlewares/errorHandler.js';

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Resolución diferida para no registrar modelos al importar `app.js`.
const resolveProductModel = () => {
  const model = mongoose.models.Product;
  if (!model) {
    throw new AppError(
      'La búsqueda de productos aún no está disponible: falta registrar los modelos de la base de datos.',
      503,
      'PRODUCTS_DATA_UNAVAILABLE'
    );
  }
  return model;
};

/**
 * Repositorio de lectura de productos para el POS (RF-3).
 *
 * El CRUD completo de inventario pertenece a E3 (RF-7); aquí solo se expone la
 * búsqueda que consume el punto de venta.
 */
export const createMongooseProductsRepository = () => ({
  search: (term, { limit = 50 } = {}) => {
    const regex = new RegExp(escapeRegExp(term), 'i');

    return resolveProductModel()
      .find({
        active: true,
        $or: [{ barcode: term }, { name: regex }, { barcode: regex }],
      })
      .select('barcode name salePrice stock unit active')
      .limit(limit)
      .lean()
      .exec();
  },
});

export default createMongooseProductsRepository();
