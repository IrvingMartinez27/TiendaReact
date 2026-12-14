import mongoose from 'mongoose';
import { AppError } from '../middlewares/errorHandler.js';

/**
 * Repositorio de lectura para métricas del Dashboard (S6-2 / RF-2 Parte A).
 *
 * No define schemas: consume los modelos `Sale` y `Product` registrados por la
 * rama de schemas Mongoose (T1-2). Contrato de campos que se espera de ellos:
 *
 *  Sale:    createdAt (Date), total (Number),
 *           payment.cash (Number), payment.card (Number)  -> montos aplicados al total,
 *           items[]: { product (ObjectId), name (String), quantity (Number),
 *                      unitCost (Number), subtotal (Number) }
 *  Product: name (String), cost (Number), stock (Number), minStock (Number),
 *           unit (String), active (Boolean)
 */

const SERVER_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

const resolveModel = (name) => {
  const model = mongoose.models[name];
  if (!model) {
    throw new AppError(
      'Las métricas del Dashboard aún no están disponibles: falta el modelo de ventas o productos.',
      503,
      'DASHBOARD_DATA_UNAVAILABLE'
    );
  }
  return model;
};

const matchRange = ({ from, to }) => ({ $match: { createdAt: { $gte: from, $lt: to } } });

export const createMongooseDashboardRepository = ({ timezone = SERVER_TIMEZONE } = {}) => ({
  getSalesSummary: async (range) => {
    const [summary] = await resolveModel('Sale').aggregate([
      matchRange(range),
      {
        $project: {
          total: 1,
          cash: { $ifNull: ['$payment.cash', 0] },
          card: { $ifNull: ['$payment.card', 0] },
          cost: {
            $sum: {
              $map: {
                input: { $ifNull: ['$items', []] },
                as: 'item',
                in: {
                  $multiply: [
                    { $ifNull: ['$$item.quantity', 0] },
                    { $ifNull: ['$$item.unitCost', 0] },
                  ],
                },
              },
            },
          },
        },
      },
      {
        $group: {
          _id: null,
          revenue: { $sum: '$total' },
          cost: { $sum: '$cost' },
          cash: { $sum: '$cash' },
          card: { $sum: '$card' },
          transactions: { $sum: 1 },
        },
      },
    ]);

    return summary || { revenue: 0, cost: 0, cash: 0, card: 0, transactions: 0 };
  },

  getDailySales: async (range) => {
    const rows = await resolveModel('Sale').aggregate([
      matchRange(range),
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone } },
          total: { $sum: '$total' },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return rows.map(({ _id, total, transactions }) => ({ date: _id, total, transactions }));
  },

  getTopProduct: async (range) => {
    const [top] = await resolveModel('Sale').aggregate([
      matchRange(range),
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          quantity: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.subtotal' },
        },
      },
      { $sort: { quantity: -1, revenue: -1 } },
      { $limit: 1 },
    ]);

    if (!top) return null;
    return {
      productId: top._id ? top._id.toString() : null,
      name: top.name,
      quantity: top.quantity,
      revenue: top.revenue,
    };
  },

  getLowStockProducts: async () => {
    const products = await resolveModel('Product')
      .find({ active: true, $expr: mongoose.trusted({ $lte: ['$stock', '$minStock'] }) })
      .select('name stock minStock unit')
      .sort({ stock: 1 })
      .limit(50)
      .lean()
      .exec();

    return products.map((product) => ({
      id: product._id.toString(),
      name: product.name,
      stock: product.stock,
      minStock: product.minStock,
      unit: product.unit,
    }));
  },

  getProductSales: async (range) => {
    const rows = await resolveModel('Sale').aggregate([
      matchRange(range),
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          quantity: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.subtotal' },
        },
      },
      { $sort: { quantity: -1, revenue: -1 } },
    ]);

    return rows.map(({ _id, name, quantity, revenue }) => ({
      productId: _id ? _id.toString() : null,
      name,
      quantity,
      revenue,
    }));
  },

  getCatalogForAnalysis: async () => {
    resolveModel('Provider');
    const products = await resolveModel('Product')
      .find({ active: true })
      .select('name stock minStock unit cost salePrice provider')
      .populate('provider', 'name presaleDays deliveryDays')
      .sort({ stock: 1 })
      .limit(300)
      .lean()
      .exec();

    return products.map((product) => ({
      id: product._id.toString(),
      name: product.name,
      stock: product.stock,
      minStock: product.minStock,
      unit: product.unit,
      cost: product.cost,
      salePrice: product.salePrice,
      provider: product.provider
        ? {
            name: product.provider.name,
            presaleDays: product.provider.presaleDays,
            deliveryDays: product.provider.deliveryDays,
          }
        : null,
    }));
  },

  getInventoryValue: async () => {
    const [result] = await resolveModel('Product').aggregate([
      { $match: { active: true } },
      {
        $group: {
          _id: null,
          value: {
            $sum: { $multiply: [{ $ifNull: ['$cost', 0] }, { $ifNull: ['$stock', 0] }] },
          },
        },
      },
    ]);

    return result?.value || 0;
  },
});

export default createMongooseDashboardRepository();
