import mongoose from 'mongoose';
import { AppError } from '../middlewares/errorHandler.js';

/**
 * Repositorio de persistencia de ventas (E4 / RF-3, RF-4 y RF-5).
 *
 * Resuelve los modelos de forma diferida (como el repositorio del Dashboard)
 * para que `app.js` no registre modelos al importarse y las pruebas de otros
 * módulos conserven su aislamiento. `server.js` registra los 7 modelos.
 */
const resolveModel = (name) => {
  const model = mongoose.models[name];
  if (!model) {
    throw new AppError(
      'El módulo de ventas aún no está disponible: falta registrar los modelos de la base de datos.',
      503,
      'SALES_DATA_UNAVAILABLE'
    );
  }
  return model;
};

export const createMongooseSalesRepository = () => ({
  findProductsByIds: (ids) =>
    resolveModel('Product')
      // `sanitizeFilter` está activo globalmente: los operadores internos de
      // confianza deben marcarse con mongoose.trusted para no romper el cast.
      .find({ _id: mongoose.trusted({ $in: ids }) })
      .select('barcode name salePrice cost stock minStock unit active')
      .lean()
      .exec(),

  // Actualización atómica condicional: evita stock negativo ante concurrencia.
  decrementStock: (productId, quantity) =>
    resolveModel('Product')
      .findOneAndUpdate(
        { _id: productId, active: true, stock: mongoose.trusted({ $gte: quantity }) },
        { $inc: { stock: -quantity } },
        { new: true }
      )
      .lean()
      .exec(),

  // Compensación si otra línea del carrito falla después de descontar.
  restoreStock: (productId, quantity) =>
    resolveModel('Product').updateOne({ _id: productId }, { $inc: { stock: quantity } }).exec(),

  createSale: async (payload) => {
    const sale = await resolveModel('Sale').create(payload);
    return sale.toObject();
  },

  findPaginated: ({ skip, limit }) =>
    resolveModel('Sale')
      .find()
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate('cashier', 'name email')
      .lean()
      .exec(),

  count: () => resolveModel('Sale').countDocuments().exec(),

  findById: (id) =>
    resolveModel('Sale')
      .findById(id)
      .populate('cashier', 'name email')
      .lean()
      .exec(),
});

export default createMongooseSalesRepository();
