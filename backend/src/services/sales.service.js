import mongoose from 'mongoose';
import { roundMoney } from '../utils/money.js';
import { AppError } from '../middlewares/errorHandler.js';
import defaultSalesRepository from './sales.repository.js';

const TOLERANCE = 0.01;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

const httpError = (statusCode, message, code = 'SALE_ERROR') =>
  new AppError(message, statusCode, code);

const toMoney = (value) => roundMoney(Number(value) || 0);

const isFiniteNumber = (value) => Number.isFinite(Number(value));

// Une productos repetidos y valida identificador y cantidad entera >= 1.
export const normalizeItems = (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw httpError(422, 'La venta debe incluir al menos un producto.');
  }

  const merged = new Map();
  for (const item of items) {
    const productId = String(item?.productId ?? '');
    const quantity = Number(item?.quantity);

    if (!mongoose.isValidObjectId(productId)) {
      throw httpError(400, 'El identificador de un producto no es válido.', 'INVALID_IDENTIFIER');
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw httpError(422, 'La cantidad de cada producto debe ser un entero mayor o igual a 1.');
    }

    merged.set(productId, (merged.get(productId) ?? 0) + quantity);
  }

  return [...merged.entries()].map(([productId, quantity]) => ({ productId, quantity }));
};

// Calcula el desglose de pago y rechaza montos insuficientes o descuadres (RF-4).
export const buildPayment = (paymentMethod, payment, total) => {
  const input = payment ?? {};

  if (paymentMethod === 'efectivo') {
    if (!isFiniteNumber(input.received) || Number(input.received) < 0) {
      throw httpError(422, 'Ingresa el monto recibido en efectivo.');
    }

    const received = toMoney(input.received);
    if (received < total) {
      throw httpError(
        422,
        `El efectivo recibido es insuficiente. Faltan $${toMoney(total - received).toFixed(2)}.`,
        'INSUFFICIENT_CASH'
      );
    }
    return { cash: total, card: 0, received, change: toMoney(received - total) };
  }

  if (paymentMethod === 'tarjeta') {
    return { cash: 0, card: total, received: total, change: 0 };
  }

  if (paymentMethod === 'mixto') {
    if (!isFiniteNumber(input.cash) || !isFiniteNumber(input.card)) {
      throw httpError(422, 'Ingresa los montos de efectivo y tarjeta del pago mixto.');
    }

    const cash = toMoney(input.cash);
    const card = toMoney(input.card);

    if (cash < 0 || card < 0) {
      throw httpError(422, 'Los montos del pago mixto no pueden ser negativos.');
    }
    if (Math.abs(total - (cash + card)) > TOLERANCE) {
      throw httpError(
        422,
        'La suma de efectivo y tarjeta no coincide con el total de la venta.',
        'PAYMENT_MISMATCH'
      );
    }
    return { cash, card, received: cash, change: 0 };
  }

  throw httpError(422, 'El método de pago debe ser "efectivo", "tarjeta" o "mixto".');
};

const restoreStock = async (decremented, repository) => {
  await Promise.all(
    decremented.map(({ productId, quantity }) =>
      repository.restoreStock(productId, quantity)
    )
  );
};

/**
 * Registra una venta y descuenta el stock de forma atómica (RF-4).
 * Si una línea falla, compensa las líneas ya descontadas y no deja la venta.
 */
export const createSale = async (
  { items, paymentMethod, payment, cashierId },
  { repository = defaultSalesRepository } = {}
) => {
  const lines = normalizeItems(items);

  const products = await repository.findProductsByIds(lines.map((line) => line.productId));
  const byId = new Map(products.map((product) => [String(product._id), product]));

  const saleItems = lines.map(({ productId, quantity }) => {
    const product = byId.get(productId);

    if (!product) {
      throw httpError(422, 'Uno de los productos ya no existe.');
    }
    if (!product.active) {
      throw httpError(422, `El producto "${product.name}" está inactivo.`);
    }
    if (Number(product.stock) < quantity) {
      throw httpError(
        422,
        `Stock insuficiente para "${product.name}". Disponible: ${product.stock}.`,
        'INSUFFICIENT_STOCK'
      );
    }

    const unitPrice = toMoney(product.salePrice);
    if (unitPrice <= 0) {
      throw httpError(422, `El producto "${product.name}" no tiene un precio de venta válido.`);
    }

    return {
      product: product._id,
      barcode: product.barcode ?? '',
      name: product.name,
      quantity,
      unitCost: toMoney(product.cost),
      unitPrice,
      subtotal: toMoney(unitPrice * quantity),
    };
  });

  const total = toMoney(saleItems.reduce((sum, item) => sum + item.subtotal, 0));
  if (total <= 0) {
    throw httpError(422, 'El total de la venta debe ser mayor a $0.00.');
  }

  const paymentData = buildPayment(paymentMethod, payment, total);

  // Descuento atómico condicional por producto (sin stock negativo).
  const decremented = [];
  for (const { productId, quantity } of lines) {
    const updated = await repository.decrementStock(productId, quantity);

    if (!updated) {
      await restoreStock(decremented, repository);
      const name = byId.get(productId)?.name ?? 'un producto';
      throw httpError(
        422,
        `No hay stock suficiente de "${name}" para completar la venta.`,
        'INSUFFICIENT_STOCK'
      );
    }

    decremented.push({ productId, quantity });
  }

  try {
    return await repository.createSale({
      cashier: cashierId,
      items: saleItems,
      paymentMethod,
      payment: paymentData,
      total,
    });
  } catch (error) {
    await restoreStock(decremented, repository);
    throw error;
  }
};

const formatCashier = (cashier) => {
  if (!cashier) return null;
  if (typeof cashier === 'string') {
    return { id: cashier, name: 'Cajero', email: '' };
  }

  return {
    id: String(cashier._id ?? cashier.id ?? ''),
    name: cashier.name ?? '',
    email: cashier.email ?? '',
  };
};

export const formatSaleSummary = (sale) => ({
  id: String(sale._id ?? sale.id ?? ''),
  ticketNumber: sale.ticketNumber ?? '',
  createdAt: sale.createdAt,
  cashier: formatCashier(sale.cashier),
  paymentMethod: sale.paymentMethod,
  total: toMoney(sale.total),
});

export const formatSaleDetail = (sale, { includeCost = false } = {}) => ({
  ...formatSaleSummary(sale),
  items: (sale.items ?? []).map((item) => ({
    productId: String(item.product?._id ?? item.product ?? ''),
    barcode: item.barcode ?? '',
    name: item.name,
    quantity: item.quantity,
    unitPrice: toMoney(item.unitPrice),
    subtotal: toMoney(item.subtotal),
    ...(includeCost ? { unitCost: toMoney(item.unitCost) } : {}),
  })),
  payment: {
    cash: toMoney(sale.payment?.cash),
    card: toMoney(sale.payment?.card),
    received: toMoney(sale.payment?.received),
    change: toMoney(sale.payment?.change),
  },
});

const normalizePagination = ({ page, limit } = {}) => {
  const parsedPage = Number.parseInt(page, 10);
  const parsedLimit = Number.parseInt(limit, 10);

  const safePage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const safeLimit =
    Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;

  return { page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit };
};

// Historial paginado (RF-5 / S4-2).
export const listSales = async (
  options = {},
  { repository = defaultSalesRepository } = {}
) => {
  const { page, limit, skip } = normalizePagination(options);

  const [sales, total] = await Promise.all([
    repository.findPaginated({ skip, limit }),
    repository.count(),
  ]);

  return {
    sales: sales.map(formatSaleSummary),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

// Detalle del ticket. El costo unitario solo se expone al administrador.
export const getSaleById = async (
  id,
  { role } = {},
  { repository = defaultSalesRepository } = {}
) => {
  if (!mongoose.isValidObjectId(id)) {
    throw httpError(400, 'El identificador de la venta no es válido.', 'INVALID_IDENTIFIER');
  }

  const sale = await repository.findById(id);
  if (!sale) {
    throw httpError(404, 'La venta solicitada no existe.', 'SALE_NOT_FOUND');
  }

  return formatSaleDetail(sale, { includeCost: role === 'admin' });
};
