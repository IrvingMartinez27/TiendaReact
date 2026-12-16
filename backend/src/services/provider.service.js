import mongoose from 'mongoose';
import { AppError } from '../middlewares/errorHandler.js';
import Product from '../models/Product.js';
import Provider, { WEEK_DAYS } from '../models/Provider.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

const normalizeDay = (day) => {
  if (typeof day !== 'string') {
    return day;
  }

  return day
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
};

const validateAndNormalizeDays = (rawDays, field, label, errors) => {
  if (rawDays === undefined || rawDays === null) {
    return [];
  }

  if (!Array.isArray(rawDays)) {
    errors.push({
      field,
      message: `Los ${label} deben enviarse como una lista de días de lunes a domingo.`,
    });
    return [];
  }

  const normalized = [];
  const invalidValues = [];

  for (const item of rawDays) {
    const day = normalizeDay(item);
    if (typeof day === 'string' && WEEK_DAYS.includes(day)) {
      if (!normalized.includes(day)) {
        normalized.push(day);
      }
    } else {
      invalidValues.push(String(item));
    }
  }

  if (invalidValues.length > 0) {
    errors.push({
      field,
      message: `Días no válidos para ${label}: ${invalidValues.join(', ')}. Usa días de lunes a domingo.`,
    });
    return [];
  }

  // Orden consistente lunes -> domingo
  return WEEK_DAYS.filter((day) => normalized.includes(day));
};

const validateProviderPayload = (payload = {}) => {
  const errors = [];

  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  if (!name) {
    errors.push({
      field: 'name',
      message: 'El nombre del proveedor es obligatorio.',
    });
  } else if (name.length < 2) {
    errors.push({
      field: 'name',
      message: 'El nombre del proveedor debe tener al menos 2 caracteres.',
    });
  } else if (name.length > 120) {
    errors.push({
      field: 'name',
      message: 'El nombre del proveedor no puede exceder 120 caracteres.',
    });
  }

  let phone = '';
  if (payload.phone !== undefined && payload.phone !== null) {
    if (typeof payload.phone !== 'string') {
      errors.push({
        field: 'phone',
        message: 'El teléfono debe ser texto válido.',
      });
    } else {
      phone = payload.phone.trim();
      if (phone.length > 30) {
        errors.push({
          field: 'phone',
          message: 'El teléfono no puede exceder 30 caracteres.',
        });
      }
    }
  }

  let email = '';
  if (payload.email !== undefined && payload.email !== null) {
    if (typeof payload.email !== 'string') {
      errors.push({
        field: 'email',
        message: 'El correo electrónico debe ser texto válido.',
      });
    } else {
      email = payload.email.trim().toLowerCase();
      if (email && !EMAIL_REGEX.test(email)) {
        errors.push({
          field: 'email',
          message: 'El formato del correo electrónico no es válido.',
        });
      }
    }
  }

  const presaleDays = validateAndNormalizeDays(
    payload.presaleDays,
    'presaleDays',
    'días de preventa',
    errors
  );
  const deliveryDays = validateAndNormalizeDays(
    payload.deliveryDays,
    'deliveryDays',
    'días de reparto',
    errors
  );

  if (errors.length > 0) {
    throw new AppError(
      'Los datos enviados no cumplen con las validaciones requeridas.',
      422,
      'VALIDATION_ERROR',
      errors
    );
  }

  return { name, phone, email, presaleDays, deliveryDays };
};

const toPublicProvider = (doc) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(plain._id || plain.id),
    _id: String(plain._id || plain.id),
    name: plain.name,
    phone: plain.phone || '',
    email: plain.email || '',
    presaleDays: Array.isArray(plain.presaleDays) ? plain.presaleDays : [],
    deliveryDays: Array.isArray(plain.deliveryDays) ? plain.deliveryDays : [],
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

export const defaultProviderRepository = {
  async findAll({ search = '', page = DEFAULT_PAGE, limit = DEFAULT_LIMIT } = {}) {
    const filter = search
      ? mongoose.trusted({
          $or: [
            { name: { $regex: escapeRegex(search), $options: 'i' } },
            { phone: { $regex: escapeRegex(search), $options: 'i' } },
            { email: { $regex: escapeRegex(search), $options: 'i' } },
          ],
        })
      : {};
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Provider.find(filter)
        .collation({ locale: 'es', strength: 2 })
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Provider.countDocuments(filter),
    ]);

    return { items, total };
  },

  async findById(id) {
    return Provider.findById(id).lean();
  },

  async create(data) {
    const created = await Provider.create(data);
    return created.toObject();
  },

  async updateById(id, data) {
    return Provider.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    }).lean();
  },

  async countAssociatedProducts(providerId) {
    return Product.countDocuments({ provider: providerId });
  },

  async deleteById(id) {
    return Provider.findByIdAndDelete(id).lean();
  },
};

export const listProviders = async (
  query = {},
  { providerRepository = defaultProviderRepository } = {}
) => {
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const page = normalizePositiveInt(query.page, DEFAULT_PAGE);
  const limit = normalizePositiveInt(query.limit, DEFAULT_LIMIT, MAX_LIMIT);

  const { items, total } = await providerRepository.findAll({ search, page, limit });

  return {
    providers: items.map(toPublicProvider),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getProviderById = async (
  id,
  { providerRepository = defaultProviderRepository } = {}
) => {
  ensureValidObjectId(id);
  const provider = await providerRepository.findById(id);

  if (!provider) {
    throw new AppError('El proveedor solicitado no existe.', 404, 'PROVIDER_NOT_FOUND');
  }

  return toPublicProvider(provider);
};

export const createProvider = async (
  payload,
  { providerRepository = defaultProviderRepository } = {}
) => {
  const validated = validateProviderPayload(payload);
  const created = await providerRepository.create(validated);
  return toPublicProvider(created);
};

export const updateProvider = async (
  id,
  payload,
  { providerRepository = defaultProviderRepository } = {}
) => {
  ensureValidObjectId(id);
  const validated = validateProviderPayload(payload);

  const existing = await providerRepository.findById(id);
  if (!existing) {
    throw new AppError('El proveedor solicitado no existe.', 404, 'PROVIDER_NOT_FOUND');
  }

  const updated = await providerRepository.updateById(id, validated);
  return toPublicProvider(updated);
};

export const deleteProvider = async (
  id,
  { providerRepository = defaultProviderRepository } = {}
) => {
  ensureValidObjectId(id);

  const [existing, associatedProducts] = await Promise.all([
    providerRepository.findById(id),
    providerRepository.countAssociatedProducts(id),
  ]);

  if (!existing) {
    throw new AppError('El proveedor solicitado no existe.', 404, 'PROVIDER_NOT_FOUND');
  }

  if (associatedProducts > 0) {
    throw new AppError(
      `No se puede eliminar el proveedor "${existing.name}" porque tiene ${associatedProducts} producto(s) asociado(s).`,
      409,
      'PROVIDER_HAS_PRODUCTS',
      [
        {
          field: 'provider',
          message: `Existen ${associatedProducts} producto(s) vinculados a este proveedor.`,
        },
      ]
    );
  }

  const deleted = await providerRepository.deleteById(id);
  return toPublicProvider(deleted || existing);
};
