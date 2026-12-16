import mongoose from 'mongoose';
import { AppError } from '../middlewares/errorHandler.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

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

const validateCategoryPayload = (payload = {}) => {
  const rawName = typeof payload.name === 'string' ? payload.name.trim() : '';
  const errors = [];

  if (!rawName) {
    errors.push({
      field: 'name',
      message: 'El nombre de la categoría es obligatorio.',
    });
  } else if (rawName.length < 2) {
    errors.push({
      field: 'name',
      message: 'El nombre de la categoría debe tener al menos 2 caracteres.',
    });
  } else if (rawName.length > 80) {
    errors.push({
      field: 'name',
      message: 'El nombre de la categoría no puede exceder 80 caracteres.',
    });
  }

  if (errors.length > 0) {
    throw new AppError(
      'Los datos enviados no cumplen con las validaciones requeridas.',
      422,
      'VALIDATION_ERROR',
      errors
    );
  }

  return { name: rawName };
};

const toPublicCategory = (doc) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(plain._id || plain.id),
    _id: String(plain._id || plain.id),
    name: plain.name,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

export const defaultCategoryRepository = {
  async findAll({ search = '', page = DEFAULT_PAGE, limit = DEFAULT_LIMIT } = {}) {
    const filter = search
      ? { name: mongoose.trusted({ $regex: escapeRegex(search), $options: 'i' }) }
      : {};
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Category.find(filter)
        .collation({ locale: 'es', strength: 2 })
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Category.countDocuments(filter),
    ]);

    return { items, total };
  },

  async findById(id) {
    return Category.findById(id).lean();
  },

  async findByName(name, excludeId = null) {
    const filter = { name };
    if (excludeId) {
      filter._id = mongoose.trusted({ $ne: excludeId });
    }
    return Category.findOne(filter)
      .collation({ locale: 'es', strength: 2 })
      .lean();
  },

  async create(data) {
    const created = await Category.create(data);
    return created.toObject();
  },

  async updateById(id, data) {
    return Category.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    }).lean();
  },

  async countAssociatedProducts(categoryId) {
    return Product.countDocuments({ category: categoryId });
  },

  async deleteById(id) {
    return Category.findByIdAndDelete(id).lean();
  },
};

export const listCategories = async (
  query = {},
  { categoryRepository = defaultCategoryRepository } = {}
) => {
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const page = normalizePositiveInt(query.page, DEFAULT_PAGE);
  const limit = normalizePositiveInt(query.limit, DEFAULT_LIMIT, MAX_LIMIT);

  const { items, total } = await categoryRepository.findAll({ search, page, limit });

  return {
    categories: items.map(toPublicCategory),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getCategoryById = async (
  id,
  { categoryRepository = defaultCategoryRepository } = {}
) => {
  ensureValidObjectId(id);
  const category = await categoryRepository.findById(id);

  if (!category) {
    throw new AppError('La categoría solicitada no existe.', 404, 'CATEGORY_NOT_FOUND');
  }

  return toPublicCategory(category);
};

export const createCategory = async (
  payload,
  { categoryRepository = defaultCategoryRepository } = {}
) => {
  const { name } = validateCategoryPayload(payload);

  const existing = await categoryRepository.findByName(name);
  if (existing) {
    throw new AppError(
      'Ya existe una categoría con el mismo nombre.',
      409,
      'DUPLICATE_KEY',
      [{ field: 'name', message: 'El valor para "nombre" ya está registrado.' }]
    );
  }

  const created = await categoryRepository.create({ name });
  return toPublicCategory(created);
};

export const updateCategory = async (
  id,
  payload,
  { categoryRepository = defaultCategoryRepository } = {}
) => {
  ensureValidObjectId(id);
  const { name } = validateCategoryPayload(payload);

  const [current, duplicate] = await Promise.all([
    categoryRepository.findById(id),
    categoryRepository.findByName(name, id),
  ]);

  if (!current) {
    throw new AppError('La categoría solicitada no existe.', 404, 'CATEGORY_NOT_FOUND');
  }

  if (duplicate) {
    throw new AppError(
      'Ya existe una categoría con el mismo nombre.',
      409,
      'DUPLICATE_KEY',
      [{ field: 'name', message: 'El valor para "nombre" ya está registrado.' }]
    );
  }

  const updated = await categoryRepository.updateById(id, { name });
  return toPublicCategory(updated);
};

export const deleteCategory = async (
  id,
  { categoryRepository = defaultCategoryRepository } = {}
) => {
  ensureValidObjectId(id);

  const [existing, associatedProducts] = await Promise.all([
    categoryRepository.findById(id),
    categoryRepository.countAssociatedProducts(id),
  ]);

  if (!existing) {
    throw new AppError('La categoría solicitada no existe.', 404, 'CATEGORY_NOT_FOUND');
  }

  if (associatedProducts > 0) {
    throw new AppError(
      `No se puede eliminar la categoría "${existing.name}" porque tiene ${associatedProducts} producto(s) asociado(s).`,
      409,
      'CATEGORY_HAS_PRODUCTS',
      [
        {
          field: 'category',
          message: `Existen ${associatedProducts} producto(s) vinculados a esta categoría.`,
        },
      ]
    );
  }

  const deleted = await categoryRepository.deleteById(id);
  return toPublicCategory(deleted || existing);
};
