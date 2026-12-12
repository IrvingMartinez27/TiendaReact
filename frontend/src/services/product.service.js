import api from './api.js';

export const PROFIT_TYPE_OPTIONS = [
  { value: 'porcentaje', label: 'Porcentaje (%)' },
  { value: 'monto_fijo', label: 'Monto fijo (MXN)' },
];

export const PRODUCT_UNIT_OPTIONS = [
  { value: 'pieza', label: 'Pieza' },
  { value: 'kilo', label: 'Kilo' },
  { value: 'litro', label: 'Litro' },
  { value: 'caja', label: 'Caja' },
];

const UNIT_LABELS = Object.fromEntries(
  PRODUCT_UNIT_OPTIONS.map((item) => [item.value, item.label])
);

export const formatUnitLabel = (unit) => UNIT_LABELS[unit] || unit || 'Pieza';

export const roundMoney = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.round((numeric + Number.EPSILON) * 100) / 100;
};

export const calculateSalePricePreview = (cost, profitType, profitValue) => {
  const numericCost = Number(cost);
  const numericProfit = Number(profitValue);

  if (
    !Number.isFinite(numericCost) ||
    !Number.isFinite(numericProfit) ||
    numericCost < 0 ||
    numericProfit < 0
  ) {
    return null;
  }

  if (profitType === 'porcentaje') {
    return roundMoney(numericCost * (1 + numericProfit / 100));
  }

  if (profitType === 'monto_fijo') {
    return roundMoney(numericCost + numericProfit);
  }

  return null;
};

export const extractApiErrorMessage = (
  error,
  fallback = 'Ocurrió un error al comunicarse con el servidor.'
) => {
  const apiError = error?.response?.data?.error;
  if (
    apiError?.details?.length > 0 &&
    (apiError.code === 'VALIDATION_ERROR' || apiError.code === 'INVALID_REFERENCE')
  ) {
    return apiError.details.map((item) => item.message).join(' ');
  }
  return apiError?.message || fallback;
};

export const fetchProducts = async ({
  search = '',
  category = '',
  provider = '',
  active,
  page = 1,
  limit = 100,
} = {}) => {
  const params = { page, limit };
  if (search.trim()) params.search = search.trim();
  if (category) params.category = category;
  if (provider) params.provider = provider;
  if (typeof active === 'boolean') params.active = active;

  const { data } = await api.get('/products', { params });
  return data;
};

export const createProduct = async (payload) => {
  const { data } = await api.post('/products', payload);
  return data;
};

export const updateProduct = async (id, payload) => {
  const { data } = await api.put(`/products/${id}`, payload);
  return data;
};

export const updateProductStatus = async (id, active) => {
  const { data } = await api.patch(`/products/${id}/status`, { active });
  return data;
};

export const deleteProduct = async (id) => {
  const { data } = await api.delete(`/products/${id}`);
  return data;
};
