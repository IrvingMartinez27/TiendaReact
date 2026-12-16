import api from './api.js';

export const extractApiErrorMessage = (error, fallback = 'Ocurrió un error al comunicarse con el servidor.') => {
  const apiError = error?.response?.data?.error;
  if (apiError?.details?.length > 0 && apiError.code === 'VALIDATION_ERROR') {
    return apiError.details.map((item) => item.message).join(' ');
  }
  return apiError?.message || fallback;
};

export const fetchCategories = async ({ search = '', page = 1, limit = 100 } = {}) => {
  const params = { page, limit };
  if (search.trim()) {
    params.search = search.trim();
  }
  const { data } = await api.get('/categories', { params });
  return data;
};

export const createCategory = async ({ name }) => {
  const { data } = await api.post('/categories', { name });
  return data;
};

export const updateCategory = async (id, { name }) => {
  const { data } = await api.put(`/categories/${id}`, { name });
  return data;
};

export const deleteCategory = async (id) => {
  const { data } = await api.delete(`/categories/${id}`);
  return data;
};
