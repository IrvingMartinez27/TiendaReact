import { formatCurrency } from '../../utils/formatters.js';

export const formatMXN = formatCurrency;

export const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const getCartTotal = (items) =>
  roundMoney(
    items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0)
  );

export const getCartCount = (items) =>
  items.reduce((sum, item) => sum + Number(item.quantity), 0);

// Agrega una unidad respetando el stock disponible del producto.
export const addProductToCart = (items, product) => {
  const stock = Number(product.stock) || 0;
  if (stock <= 0) {
    return { items, error: `"${product.name}" no tiene existencias disponibles.` };
  }

  const existing = items.find((item) => item.id === product.id);

  if (existing) {
    if (existing.quantity >= stock) {
      return {
        items,
        error: `No puedes agregar más de ${stock} ${product.unit || 'pieza(s)'} de "${product.name}".`,
      };
    }

    return {
      items: items.map((item) =>
        item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
      ),
      error: '',
    };
  }

  return {
    items: [
      ...items,
      {
        id: product.id,
        barcode: product.barcode ?? '',
        name: product.name,
        price: Number(product.salePrice) || 0,
        stock,
        unit: product.unit ?? 'pieza',
        quantity: 1,
      },
    ],
    error: '',
  };
};

export const changeCartQuantity = (items, productId, delta) => {
  const target = items.find((item) => item.id === productId);
  if (!target) {
    return { items, error: '' };
  }

  const nextQuantity = target.quantity + delta;

  if (nextQuantity < 1) {
    return { items, error: '' };
  }
  if (nextQuantity > target.stock) {
    return {
      items,
      error: `Solo hay ${target.stock} ${target.unit || 'pieza(s)'} de "${target.name}".`,
    };
  }

  return {
    items: items.map((item) =>
      item.id === productId ? { ...item, quantity: nextQuantity } : item
    ),
    error: '',
  };
};

export const removeProductFromCart = (items, productId) =>
  items.filter((item) => item.id !== productId);

export const getPaymentState = ({ method, total, received, cash, card }) => {
  const safeTotal = roundMoney(total);

  if (safeTotal <= 0) {
    return { valid: false, change: 0, missing: 0, difference: 0, message: '' };
  }

  if (method === 'efectivo') {
    const receivedValue = received === '' || received === null ? NaN : Number(received);

    if (!Number.isFinite(receivedValue)) {
      return {
        valid: false,
        change: 0,
        missing: safeTotal,
        difference: 0,
        message: 'Ingresa el monto recibido en efectivo.',
      };
    }

    const missing = roundMoney(Math.max(0, safeTotal - receivedValue));
    return {
      valid: receivedValue >= safeTotal,
      change: roundMoney(Math.max(0, receivedValue - safeTotal)),
      missing,
      difference: 0,
      message: missing > 0 ? `Faltan ${formatMXN(missing)} para completar el cobro.` : '',
    };
  }

  if (method === 'mixto') {
    const cashValue = cash === '' || cash === null ? NaN : Number(cash);
    const cardValue = card === '' || card === null ? NaN : Number(card);

    if (!Number.isFinite(cashValue) || !Number.isFinite(cardValue)) {
      return {
        valid: false,
        change: 0,
        missing: safeTotal,
        difference: 0,
        message: 'Ingresa los montos de efectivo y tarjeta.',
      };
    }

    if (cashValue < 0 || cardValue < 0) {
      return {
        valid: false,
        change: 0,
        missing: 0,
        difference: 0,
        message: 'Los montos no pueden ser negativos.',
      };
    }

    const difference = roundMoney(safeTotal - (cashValue + cardValue));
    const isValid = Math.abs(difference) <= 0.01;

    return {
      valid: isValid,
      change: 0,
      missing: difference > 0 ? difference : 0,
      difference,
      message: isValid
        ? ''
        : difference > 0
          ? `Faltan ${formatMXN(difference)} por cubrir.`
          : `Excede por ${formatMXN(Math.abs(difference))}.`,
    };
  }

  return { valid: true, change: 0, missing: 0, difference: 0, message: '' };
};

export const PAYMENT_METHOD_LABELS = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  mixto: 'Mixto',
};

export const getPaymentLabel = (method) => PAYMENT_METHOD_LABELS[method] ?? method ?? '—';

export const extractApiError = (
  error,
  fallbackMessage = 'Ocurrió un error inesperado. Intenta nuevamente.'
) => {
  const details = error?.response?.data?.error?.details;
  if (Array.isArray(details) && details.length > 0 && details[0]?.message) {
    return details[0].message;
  }
  return error?.response?.data?.error?.message || fallbackMessage;
};
