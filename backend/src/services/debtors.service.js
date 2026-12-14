import mongoose from 'mongoose';
import { AppError } from '../middlewares/errorHandler.js';
import { roundMoney } from '../utils/money.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const MIN_AMOUNT = 0.01;

// Resolución diferida del modelo: `app.js` no registra modelos al importarse; `server.js` sí.
const resolveDebtorModel = () => {
  const model = mongoose.models.Debtor;
  if (!model) {
    throw new AppError(
      'El módulo de deudores aún no está disponible: falta registrar los modelos de la base de datos.',
      503,
      'DEBTORS_DATA_UNAVAILABLE'
    );
  }
  return model;
};

const normalizePositiveInt = (value, fallback, max = Infinity) => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.min(parsed, max);
};

const ensureValidObjectId = (id) => {
  if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(
      'El formato del campo "identificador" no es válido.',
      400,
      'INVALID_IDENTIFIER',
      [{ field: 'id', message: 'Identificador o tipo de dato inválido.' }]
    );
  }
};

const parseAmount = (value) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return Number.NaN;
};

const validateDebtorPayload = (payload = {}) => {
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const amount = roundMoney(parseAmount(payload.amount));
  const notes = typeof payload.notes === 'string' ? payload.notes.trim() : '';
  const errors = [];

  if (!name) {
    errors.push({ field: 'name', message: 'El nombre de la persona deudora es obligatorio.' });
  } else if (name.length < 2) {
    errors.push({ field: 'name', message: 'El nombre debe tener al menos 2 caracteres.' });
  } else if (name.length > 120) {
    errors.push({ field: 'name', message: 'El nombre no puede exceder 120 caracteres.' });
  }

  if (!Number.isFinite(amount) || amount < MIN_AMOUNT) {
    errors.push({ field: 'amount', message: 'La cantidad adeudada debe ser de al menos $0.01.' });
  }

  if (payload.notes !== undefined && payload.notes !== null && typeof payload.notes !== 'string') {
    errors.push({ field: 'notes', message: 'Las notas deben ser texto.' });
  } else if (notes.length > 500) {
    errors.push({ field: 'notes', message: 'Las notas no pueden exceder 500 caracteres.' });
  }

  if (errors.length > 0) {
    throw new AppError(
      'Los datos enviados no cumplen con las validaciones requeridas.',
      422,
      'VALIDATION_ERROR',
      errors
    );
  }

  return { name, amount, notes };
};

const toPublicDebtor = (doc) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(plain._id || plain.id),
    _id: String(plain._id || plain.id),
    name: plain.name,
    amount: plain.amount,
    notes: plain.notes || '',
    paid: Boolean(plain.paid),
    paidAt: plain.paidAt || null,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

export const defaultDebtorRepository = {
  async findPending({ page = DEFAULT_PAGE, limit = DEFAULT_LIMIT } = {}) {
    const Debtor = resolveDebtorModel();
    const filter = { paid: false };
    const skip = (page - 1) * limit;

    const [items, total, [sum]] = await Promise.all([
      Debtor.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Debtor.countDocuments(filter),
      Debtor.aggregate([
        { $match: filter },
        { $group: { _id: null, totalPending: { $sum: '$amount' } } },
      ]),
    ]);

    return { items, total, totalPending: sum?.totalPending || 0 };
  },

  async findById(id) {
    return resolveDebtorModel().findById(id).lean();
  },

  async create(data) {
    const created = await resolveDebtorModel().create(data);
    return created.toObject();
  },

  // Actualización atómica condicional: solo liquida si sigue pendiente.
  async markPaid(id, paidAt) {
    return resolveDebtorModel().findOneAndUpdate(
      { _id: id, paid: false },
      { $set: { paid: true, paidAt } },
      { new: true, runValidators: true }
    ).lean();
  },
};

export const listDebtors = async (
  query = {},
  { debtorRepository = defaultDebtorRepository } = {}
) => {
  const page = normalizePositiveInt(query.page, DEFAULT_PAGE);
  const limit = normalizePositiveInt(query.limit, DEFAULT_LIMIT, MAX_LIMIT);

  const { items, total, totalPending } = await debtorRepository.findPending({ page, limit });

  return {
    debtors: items.map(toPublicDebtor),
    totalPending: roundMoney(totalPending),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const createDebtor = async (
  payload,
  { createdBy = null } = {},
  { debtorRepository = defaultDebtorRepository } = {}
) => {
  const data = validateDebtorPayload(payload);
  const created = await debtorRepository.create({
    ...data,
    createdBy: createdBy && mongoose.Types.ObjectId.isValid(createdBy) ? createdBy : null,
  });
  return toPublicDebtor(created);
};

export const payDebtor = async (
  id,
  { debtorRepository = defaultDebtorRepository, now = () => new Date() } = {}
) => {
  ensureValidObjectId(id);

  const updated = await debtorRepository.markPaid(id, now());
  if (updated) {
    return toPublicDebtor(updated);
  }

  const existing = await debtorRepository.findById(id);
  if (!existing) {
    throw new AppError('La persona deudora solicitada no existe.', 404, 'DEBTOR_NOT_FOUND');
  }

  throw new AppError(
    'Esta deuda ya fue liquidada anteriormente.',
    409,
    'DEBT_ALREADY_PAID',
    [{ field: 'paid', message: 'La deuda ya está marcada como pagada.' }]
  );
};
