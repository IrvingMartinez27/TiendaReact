import api from './api.js';

export const fetchDashboardMetrics = async ({ signal } = {}) => {
  const { data } = await api.get('/dashboard/metrics', { signal });
  return data.metrics;
};

// El análisis con IA tarda más que el resto de la API (el servidor corta a los 20 s).
export const requestDashboardAnalysis = async () => {
  const { data } = await api.post('/dashboard/analysis', {}, { timeout: 30000 });
  return data;
};
