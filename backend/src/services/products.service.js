import mongoose from 'mongoose';
import { AppError } from '../middlewares/errorHandler.js';
import Category from '../models/Category.js';
import Product, {
  PRODUCT_UNITS,
  PROFIT_TYPES,
  calculateSalePrice,
  roundMoney,
} from '../models/Product.js';
import Provider from '../models/Provider.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const POS_SEARCH_LIMIT = 20;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizePositiveInt = (value, fallback, max = Infinity) => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.min(parsed, max);
};

const ensureValidObjectId = (id, field = 'id', label = 'identificador') => {
  if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(
      `El formato del campo "${label}" no es válido.`,
      400,
      'INVALID_IDENTIFIER',
      [{ field, message: 'Identificador o tipo de dato inválido.' }]
    );
  }
};

const parseNonNegativeNumber = (value, field, label, errors, { required = true, defaultValue = 0 } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) {
      errors.push({ field, message: `El campo ${label} es obligatorio.` });
      return NaN;
    }
    return defaultValue;
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    errors.push({ field, message: `El campo ${label} debe ser un número válido.` });
    return NaN;
  }

  if (numeric < 0) {
    errors.push({ field, message: `El campo ${label} no puede ser negativo.` });
    return NaN;
  }

  return numeric;
};

const normalizeOptionalBarcode = (value, errors) => {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== 'string') {
    errors.push({
      field: 'barcode',
      message: 'El código de barras debe ser texto válido.',
    });
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  if (trimmed.length > 64) {
    errors.push({
      field: 'barcode',
      message: 'El código de barras no puede exceder 64 caracteres.',
    });
    return undefined;
  }

  return trimmed;
};

const validateProductPayload = (payload = {}) => {
  const errors = [];

  const barcode = normalizeOptionalBarcode(payload.barcode, errors);

  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  if (!name) {
    errors.push({
      field: 'name',
      message: 'El nombre del producto es obligatorio.',
    });
  } else if (name.length < 2) {
    errors.push({
      field: 'name',
      message: 'El nombre del producto debe tener al menos 2 caracteres.',
    });
  } else if (name.length > 150) {
    errors.push({
      field: 'name',
      message: 'El nombre del producto no puede exceder 150 caracteres.',
    });
  }

  const category = typeof payload.category === 'string' ? payload.category.trim() : '';
  if (!category) {
    errors.push({
      field: 'category',
      message: 'La categoría del producto es obligatoria.',
    });
  } else if (!mongoose.Types.ObjectId.isValid(category)) {
    errors.push({
      field: 'category',
      message: 'El identificador de la categoría no es válido.',
    });
  }

  const provider = typeof payload.provider === 'string' ? payload.provider.trim() : '';
  if (!provider) {
    errors.push({
      field: 'provider',
      message: 'El proveedor del producto es obligatorio.',
    });
  } else if (!mongoose.Types.ObjectId.isValid(provider)) {
    errors.push({
      field: 'provider',
      message: 'El identificador del proveedor no es válido.',
    });
  }

  const rawCost = parseNonNegativeNumber(payload.cost, 'cost', 'costo de proveedor', errors, {
    required: true,
  });
  const cost = Number.isFinite(rawCost) ? roundMoney(rawCost) : rawCost;

  const profitType =
    typeof payload.profitType === 'string' && payload.profitType.trim()
      ? payload.profitType.trim()
      : 'porcentaje';
  if (!PROFIT_TYPES.includes(profitType)) {
    errors.push({
      field: 'profitType',
      message: 'El tipo de ganancia debe ser "porcentaje" o "monto_fijo".',
    });
  }

  const rawProfitValue = parseNonNegativeNumber(
    payload.profitValue,
    'profitValue',
    'valor de ganancia',
    errors,
    { required: true }
  );
  const profitValue = Number.isFinite(rawProfitValue) ? roundMoney(rawProfitValue) : rawProfitValue;

  const stock = parseNonNegativeNumber(payload.stock, 'stock', 'stock actual', errors, {
    required: false,
    defaultValue: 0,
  });

  const minStock = parseNonNegativeNumber(payload.minStock, 'minStock', 'stock mínimo', errors, {
    required: false,
    defaultValue: 0,
  });

  const unit =
    typeof payload.unit === 'string' && payload.unit.trim() ? payload.unit.trim() : 'pieza';
  if (!PRODUCT_UNITS.includes(unit)) {
    errors.push({
      field: 'unit',
      message: 'La unidad debe ser "pieza", "kilo", "litro" o "caja".',
    });
  }

  let active = true;
  if (payload.active !== undefined) {
    if (typeof payload.active !== 'boolean') {
      errors.push({
        field: 'active',
        message: 'El estado activo debe ser verdadero o falso.',
      });
    } else {
      active = payload.active;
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

  const salePrice = calculateSalePrice(cost, profitType, profitValue);

  return {
    barcode,
    name,
    category,
    provider,
    cost,
    profitType,
    profitValue,
    salePrice,
    stock,
    minStock,
    unit,
    active,
  };
};

const formatRef = (refValue) => {
  if (!refValue) return null;
  if (typeof refValue === 'object' && refValue !== null) {
    const id = String(refValue._id || refValue.id || '');
    return {
      id,
      _id: id,
      name: refValue.name || '',
    };
  }
  const id = String(refValue);
  return { id, _id: id, name: '' };
};

const toPublicProduct = (doc) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const id = String(plain._id || plain.id);
  const category = formatRef(plain.category);
  const provider = formatRef(plain.provider);

  return {
    id,
    _id: id,
    barcode: plain.barcode || '',
    name: plain.name,
    category,
    categoryId: category?.id || '',
    provider,
    providerId: provider?.id || '',
    cost: roundMoney(plain.cost),
    profitType: plain.profitType,
    profitValue: roundMoney(plain.profitValue),
    salePrice: roundMoney(plain.salePrice),
    stock: Number(plain.stock) || 0,
    minStock: Number(plain.minStock) || 0,
    unit: plain.unit || 'pieza',
    active: plain.active !== false,
    lowStock: (Number(plain.stock) || 0) <= (Number(plain.minStock) || 0),
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

// Proyección pública para POS: nunca expone costos ni márgenes al cajero (RF-2/RF-3)
const toPosProduct = (doc) => {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(plain._id || plain.id || ''),
    barcode: plain.barcode || '',
    name: plain.name,
    salePrice: roundMoney(plain.salePrice),
    stock: Number(plain.stock) || 0,
    unit: plain.unit || 'pieza',
  };
};

const searchPriority = (product, term) => {
  const normalizedTerm = term.toLowerCase();
  const barcode = String(product.barcode || '');
  const barcodeLower = barcode.toLowerCase();
  const nameLower = String(product.name || '').toLowerCase();

  // Prioridad 0: coincidencia exacta de código de barras (RF-7 y RNF de rendimiento)
  if (barcode && (barcode === term || barcodeLower === normalizedTerm)) return 0;
  if (barcode && barcodeLower.startsWith(normalizedTerm)) return 1;
  if (nameLower.startsWith(normalizedTerm)) return 2;
  return 3;
};

const sortBySearchRelevance = (items, search) => {
  if (!search) {
    return items.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'es'));
  }

  return items.slice().sort((a, b) => {
    const diff = searchPriority(a, search) - searchPriority(b, search);
    if (diff !== 0) return diff;
    return String(a.name).localeCompare(String(b.name), 'es');
  });
};

export const defaultProductRepository = {
  async findAll({ search = '', category = '', provider = '', active } = {}) {
    const filter = {};

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ barcode: search }, { barcode: regex }, { name: regex }];
    }

    if (category) {
      filter.category = category;
    }

    if (provider) {
      filter.provider = provider;
    }

    if (typeof active === 'boolean') {
      filter.active = active;
    }

    return Product.find(mongoose.trusted(filter))
      .populate('category', 'name')
      .populate('provider', 'name')
      .sort({ name: 1 })
      .lean();
  },

  async search(term) {
    const regex = new RegExp(escapeRegex(term), 'i');
    return Product.find(
      mongoose.trusted({
        active: true,
        $or: [{ barcode: term }, { barcode: regex }, { name: regex }],
      })
    )
      .select('barcode name salePrice stock unit')
      .limit(POS_SEARCH_LIMIT * 2)
      .lean();
  },

  async findById(id) {
    return Product.findById(id)
      .populate('category', 'name')
      .populate('provider', 'name')
      .lean();
  },

  async findByBarcode(barcode, excludeId = null) {
    if (!barcode) return null;
    const filter = { barcode };
    if (excludeId) {
      filter._id = mongoose.trusted({ $ne: excludeId });
    }
    return Product.findOne(filter).lean();
  },

  async categoryExists(categoryId) {
    const exists = await Category.exists({ _id: categoryId });
    return Boolean(exists);
  },

  async providerExists(providerId) {
    const exists = await Provider.exists({ _id: providerId });
    return Boolean(exists);
  },

  async create(data) {
    const created = await Product.create(data);
    return Product.findById(created._id)
      .populate('category', 'name')
      .populate('provider', 'name')
      .lean();
  },

  async updateById(id, data) {
    const updateDoc = { $set: {} };
    const unsetDoc = {};

    for (const [key, value] of Object.entries(data)) {
      if (key === 'barcode' && value === undefined) {
        unsetDoc.barcode = 1;
      } else if (value !== undefined) {
        updateDoc.$set[key] = value;
      }
    }

    if (Object.keys(unsetDoc).length > 0) {
      updateDoc.$unset = unsetDoc;
    }

    return Product.findByIdAndUpdate(id, updateDoc, {
      new: true,
      runValidators: true,
    })
      .populate('category', 'name')
      .populate('provider', 'name')
      .lean();
  },

  async deleteById(id) {
    return Product.findByIdAndDelete(id).lean();
  },
};

export const searchProducts = async (
  term,
  { repository = defaultProductRepository, productRepository } = {}
) => {
  const repo = productRepository || repository;
  const search = String(term ?? '').trim();
  if (search.length === 0) {
    return [];
  }

  const rawProducts =
    typeof repo.search === 'function'
      ? await repo.search(search)
      : await repo.findAll({ search, active: true });

  return sortBySearchRelevance(rawProducts, search)
    .slice(0, POS_SEARCH_LIMIT)
    .map(toPosProduct);
};

export const listProducts = async (
  query = {},
  { productRepository = defaultProductRepository } = {}
) => {
  const search = typeof (query.search ?? query.q) === 'string' ? (query.search ?? query.q).trim() : '';
  const page = normalizePositiveInt(query.page, DEFAULT_PAGE);
  const limit = normalizePositiveInt(query.limit, DEFAULT_LIMIT, MAX_LIMIT);

  let category = '';
  if (typeof query.category === 'string' && query.category.trim()) {
    category = query.category.trim();
    ensureValidObjectId(category, 'category', 'categoría');
  }

  let provider = '';
  if (typeof query.provider === 'string' && query.provider.trim()) {
    provider = query.provider.trim();
    ensureValidObjectId(provider, 'provider', 'proveedor');
  }

  let active;
  if (query.active === 'true' || query.active === true) {
    active = true;
  } else if (query.active === 'false' || query.active === false) {
    active = false;
  }

  const allMatches = await productRepository.findAll({ search, category, provider, active });
  const sorted = sortBySearchRelevance(allMatches, search);
  const total = sorted.length;
  const skip = (page - 1) * limit;
  const paginated = sorted.slice(skip, skip + limit);

  return {
    products: paginated.map(toPublicProduct),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getProductById = async (
  id,
  { productRepository = defaultProductRepository } = {}
) => {
  ensureValidObjectId(id);
  const product = await productRepository.findById(id);

  if (!product) {
    throw new AppError('El producto solicitado no existe.', 404, 'PRODUCT_NOT_FOUND');
  }

  return toPublicProduct(product);
};

const verifyReferencesAndBarcode = async (
  { category, provider, barcode },
  excludeId,
  productRepository
) => {
  const [hasCategory, hasProvider, existingBarcode] = await Promise.all([
    productRepository.categoryExists(category),
    productRepository.providerExists(provider),
    barcode ? productRepository.findByBarcode(barcode, excludeId) : Promise.resolve(null),
  ]);

  const refErrors = [];
  if (!hasCategory) {
    refErrors.push({
      field: 'category',
      message: 'La categoría seleccionada no existe.',
    });
  }
  if (!hasProvider) {
    refErrors.push({
      field: 'provider',
      message: 'El proveedor seleccionado no existe.',
    });
  }

  if (refErrors.length > 0) {
    throw new AppError(
      'Las referencias de categoría o proveedor no son válidas.',
      422,
      'INVALID_REFERENCE',
      refErrors
    );
  }

  if (existingBarcode) {
    throw new AppError(
      'Ya existe un producto con el mismo código de barras.',
      409,
      'DUPLICATE_KEY',
      [{ field: 'barcode', message: 'El valor para "código de barras" ya está registrado.' }]
    );
  }
};

export const createProduct = async (
  payload,
  { productRepository = defaultProductRepository } = {}
) => {
  const validated = validateProductPayload(payload);
  await verifyReferencesAndBarcode(validated, null, productRepository);

  const created = await productRepository.create(validated);
  return toPublicProduct(created);
};

export const updateProduct = async (
  id,
  payload,
  { productRepository = defaultProductRepository } = {}
) => {
  ensureValidObjectId(id);
  const validated = validateProductPayload(payload);

  const existing = await productRepository.findById(id);
  if (!existing) {
    throw new AppError('El producto solicitado no existe.', 404, 'PRODUCT_NOT_FOUND');
  }

  await verifyReferencesAndBarcode(validated, id, productRepository);

  const updated = await productRepository.updateById(id, validated);
  return toPublicProduct(updated);
};

export const updateProductStatus = async (
  id,
  { active } = {},
  { productRepository = defaultProductRepository } = {}
) => {
  ensureValidObjectId(id);

  if (typeof active !== 'boolean') {
    throw new AppError(
      'El campo "active" debe ser verdadero o falso.',
      422,
      'VALIDATION_ERROR',
      [{ field: 'active', message: 'Indica si el producto estará activo o inactivo.' }]
    );
  }

  const existing = await productRepository.findById(id);
  if (!existing) {
    throw new AppError('El producto solicitado no existe.', 404, 'PRODUCT_NOT_FOUND');
  }

  const updated = await productRepository.updateById(id, { active });
  return toPublicProduct(updated);
};

export const deleteProduct = async (
  id,
  { productRepository = defaultProductRepository } = {}
) => {
  ensureValidObjectId(id);

  const existing = await productRepository.findById(id);
  if (!existing) {
    throw new AppError('El producto solicitado no existe.', 404, 'PRODUCT_NOT_FOUND');
  }

  const deleted = await productRepository.deleteById(id);
  return toPublicProduct(deleted || existing);
};
