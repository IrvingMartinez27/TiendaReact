import api from './api.js';

export const searchPosProducts = async (term, { signal } = {}) => {
  const { data } = await api.get('/products/search', {
    params: { q: term },
    signal,
  });
  return data.products ?? [];
};

export const createSale = async (payload) => {
  const { data } = await api.post('/sales', payload);
  return { sale: data.data, message: data.message };
};

export const fetchSales = async ({ page = 1, limit = 10, signal } = {}) => {
  const { data } = await api.get('/sales', {
    params: { page, limit },
    signal,
  });
  return data;
};

export const fetchSaleById = async (id, { signal } = {}) => {
  const { data } = await api.get(`/sales/${id}`, { signal });
  return data.data;
};

export default {
  searchPosProducts,
  createSale,
  fetchSales,
  fetchSaleById,
};
