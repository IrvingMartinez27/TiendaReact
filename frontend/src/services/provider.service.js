import api from './api.js';

export const WEEK_DAY_OPTIONS = [
  { value: 'lunes', label: 'Lunes', short: 'Lun' },
  { value: 'martes', label: 'Martes', short: 'Mar' },
  { value: 'miercoles', label: 'Miércoles', short: 'Mié' },
  { value: 'jueves', label: 'Jueves', short: 'Jue' },
  { value: 'viernes', label: 'Viernes', short: 'Vie' },
  { value: 'sabado', label: 'Sábado', short: 'Sáb' },
  { value: 'domingo', label: 'Domingo', short: 'Dom' },
];

const DAY_LABEL_MAP = Object.fromEntries(
  WEEK_DAY_OPTIONS.map((item) => [item.value, item.short])
);

export const formatWeekDayShort = (day) => DAY_LABEL_MAP[day] || day;

export const extractApiErrorMessage = (error, fallback = 'Ocurrió un error al comunicarse con el servidor.') => {
  const apiError = error?.response?.data?.error;
  if (apiError?.details?.length > 0 && apiError.code === 'VALIDATION_ERROR') {
    return apiError.details.map((item) => item.message).join(' ');
  }
  return apiError?.message || fallback;
};

export const fetchProviders = async ({ search = '', page = 1, limit = 100 } = {}) => {
  const params = { page, limit };
  if (search.trim()) {
    params.search = search.trim();
  }
  const { data } = await api.get('/providers', { params });
  return data;
};

export const createProvider = async (payload) => {
  const { data } = await api.post('/providers', payload);
  return data;
};

export const updateProvider = async (id, payload) => {
  const { data } = await api.put(`/providers/${id}`, payload);
  return data;
};

export const deleteProvider = async (id) => {
  const { data } = await api.delete(`/providers/${id}`);
  return data;
};
