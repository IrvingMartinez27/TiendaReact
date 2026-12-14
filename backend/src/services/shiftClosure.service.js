import mongoose from 'mongoose';
import { AppError } from '../middlewares/errorHandler.js';
import { roundMoney } from '../utils/money.js';

const TOP_PRODUCTS_LIMIT = 3;

const startOfDay = (date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};

const parseAmount = (value) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return Number.NaN;
};

// Resolución diferida de modelos: `app.js` no registra modelos al importarse; `server.js` sí.
const resolveModel = (name) => {
  const model = mongoose.models[name];
  if (!model) {
    throw new AppError(
      'El corte de turno aún no está disponible: falta registrar los modelos de la base de datos.',
      503,
      'SHIFT_CLOSURE_DATA_UNAVAILABLE'
    );
  }
  return model;
};

const matchRange = ({ from, to }) => ({ $match: { createdAt: { $gte: from, $lt: to } } });

export const defaultShiftClosureRepository = {
  async findLastClosure() {
    return resolveModel('ShiftClosure').findOne().sort({ periodEnd: -1 }).lean();
  },

  async getSalesSummary(range) {
    const [summary] = await resolveModel('Sale').aggregate([
      matchRange(range),
      {
        $project: {
          total: 1,
          cash: { $ifNull: ['$payment.cash', 0] },
          card: { $ifNull: ['$payment.card', 0] },
          quantity: { $sum: '$items.quantity' },
          cost: {
            $sum: {
              $map: {
                input: { $ifNull: ['$items', []] },
                as: 'item',
                in: { $multiply: ['$$item.quantity', '$$item.unitCost'] },
              },
            },
          },
        },
      },
      {
        $group: {
          _id: null,
          salesCount: { $sum: 1 },
          productsSold: { $sum: '$quantity' },
          cashTotal: { $sum: '$cash' },
          cardTotal: { $sum: '$card' },
          totalRevenue: { $sum: '$total' },
          totalCost: { $sum: '$cost' },
        },
      },
    ]);

    return (
      summary || {
        salesCount: 0,
        productsSold: 0,
        cashTotal: 0,
        cardTotal: 0,
        totalRevenue: 0,
        totalCost: 0,
      }
    );
  },

  async getTopProducts(range, limit = TOP_PRODUCTS_LIMIT) {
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
      { $limit: limit },
    ]);

    return rows.map((row) => ({
      product: row._id ? String(row._id) : null,
      name: row.name,
      quantity: row.quantity,
      revenue: row.revenue,
    }));
  },

  async create(data) {
    const created = await resolveModel('ShiftClosure').create(data);
    return created.toObject();
  },

  async updatePrediction(id, aiPrediction) {
    return resolveModel('ShiftClosure').findByIdAndUpdate(
      id,
      { $set: { aiPrediction } },
      { new: true, runValidators: true }
    ).lean();
  },
};

/**
 * Predicción por defecto mientras no se conecte el servicio de IA (S6-3 / AZAMAR-111).
 * Contrato: async ({ closure }) => ({ available, summary, estimatedSales, reason }).
 */
export const unavailablePrediction = async () => ({
  available: false,
  summary: '',
  estimatedSales: null,
  reason: 'La predicción de ventas con IA no está disponible por el momento.',
});

const normalizePrediction = (prediction) => ({
  available: Boolean(prediction?.available),
  summary: typeof prediction?.summary === 'string' ? prediction.summary : '',
  estimatedSales: Number.isFinite(prediction?.estimatedSales)
    ? roundMoney(prediction.estimatedSales)
    : null,
  reason: typeof prediction?.reason === 'string' ? prediction.reason : '',
});

const toPublicClosure = (doc) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(plain._id || plain.id),
    _id: String(plain._id || plain.id),
    periodStart: plain.periodStart,
    periodEnd: plain.periodEnd,
    salesCount: plain.salesCount,
    productsSold: plain.productsSold,
    cashTotal: plain.cashTotal,
    cardTotal: plain.cardTotal,
    totalRevenue: plain.totalRevenue,
    totalCost: plain.totalCost,
    grossProfit: plain.grossProfit,
    netProfit: plain.netProfit,
    topProducts: plain.topProducts || [],
    nextShiftCash: plain.nextShiftCash,
    aiPrediction: plain.aiPrediction ? normalizePrediction(plain.aiPrediction) : null,
    closedBy: plain.closedBy ? String(plain.closedBy) : null,
    createdAt: plain.createdAt,
  };
};

/**
 * RF-10: consolida desde el último corte (o 00:00 de hoy si no hay cortes).
 * Ganancia bruta = total de ingresos; ganancia neta = ingresos − costo de productos.
 * El Top 3 corresponde al mismo periodo del turno.
 */
export const buildShiftPreview = async ({
  repository = defaultShiftClosureRepository,
  now = new Date(),
} = {}) => {
  const lastClosure = await repository.findLastClosure();
  const periodStart = lastClosure?.periodEnd ? new Date(lastClosure.periodEnd) : startOfDay(now);
  const periodEnd = new Date(now);
  const range = { from: periodStart, to: periodEnd };

  const [summary, topProducts] = await Promise.all([
    repository.getSalesSummary(range),
    repository.getTopProducts(range, TOP_PRODUCTS_LIMIT),
  ]);

  const totalRevenue = roundMoney(summary.totalRevenue || 0);
  const totalCost = roundMoney(summary.totalCost || 0);

  return {
    periodStart,
    periodEnd,
    lastClosureAt: lastClosure?.periodEnd || null,
    salesCount: summary.salesCount || 0,
    productsSold: summary.productsSold || 0,
    cashTotal: roundMoney(summary.cashTotal || 0),
    cardTotal: roundMoney(summary.cardTotal || 0),
    totalRevenue,
    totalCost,
    grossProfit: totalRevenue,
    netProfit: roundMoney(totalRevenue - totalCost),
    topProducts: topProducts.map((item) => ({
      product: item.product,
      name: item.name,
      quantity: item.quantity,
      revenue: roundMoney(item.revenue || 0),
    })),
  };
};

const validateClosePayload = (payload = {}) => {
  const errors = [];
  const nextShiftCash = roundMoney(parseAmount(payload.nextShiftCash));

  if (!Number.isFinite(nextShiftCash) || nextShiftCash < 0) {
    errors.push({
      field: 'nextShiftCash',
      message: 'Captura el efectivo en caja para el siguiente turno (cero o mayor).',
    });
  }

  let expectedStart = null;
  if (payload.periodStart !== undefined && payload.periodStart !== null) {
    expectedStart = new Date(payload.periodStart);
    if (typeof payload.periodStart !== 'string' || Number.isNaN(expectedStart.getTime())) {
      errors.push({ field: 'periodStart', message: 'La fecha de inicio del periodo no es válida.' });
    }
  }

  if (errors.length > 0) {
    throw new AppError(
      'Los datos enviados no cumplen con las validaciones requeridas.',
      422,
      'VALIDATION_ERROR',
      errors
    );
  }

  return { nextShiftCash, expectedStart };
};

export const closeShift = async (
  payload,
  { closedBy } = {},
  {
    repository = defaultShiftClosureRepository,
    predictNextDay = unavailablePrediction,
    now = new Date(),
  } = {}
) => {
  const { nextShiftCash, expectedStart } = validateClosePayload(payload);

  if (!closedBy || !mongoose.Types.ObjectId.isValid(closedBy)) {
    throw new AppError('Acceso denegado. Debes iniciar sesión para continuar.', 401, 'UNAUTHENTICATED');
  }

  const preview = await buildShiftPreview({ repository, now });

  // Evita guardar un periodo distinto al que el administrador revisó (otro corte en medio).
  if (expectedStart && expectedStart.getTime() !== preview.periodStart.getTime()) {
    throw new AppError(
      'Se registró otro corte mientras revisabas el resumen. Vuelve a abrir el corte para ver las cifras actualizadas.',
      409,
      'SHIFT_PERIOD_CHANGED'
    );
  }

  const { lastClosureAt: _lastClosureAt, ...metrics } = preview;
  const created = await repository.create({
    ...metrics,
    closedBy,
    nextShiftCash,
  });

  // RF-11: la IA nunca bloquea el cierre; cualquier fallo devuelve una respuesta controlada.
  let prediction;
  try {
    prediction = normalizePrediction(await predictNextDay({ closure: toPublicClosure(created) }));
  } catch {
    prediction = normalizePrediction(await unavailablePrediction());
  }

  let saved = created;
  try {
    saved = (await repository.updatePrediction(created._id, prediction)) || created;
  } catch {
    saved = created;
  }

  return { closure: { ...toPublicClosure(saved), aiPrediction: prediction }, prediction };
};
