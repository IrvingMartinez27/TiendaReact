import api from './api.js';

export const fetchDashboardMetrics = async ({ signal } = {}) => {
  const { data } = await api.get('/dashboard/metrics', { signal });
  return data.metrics;
};
