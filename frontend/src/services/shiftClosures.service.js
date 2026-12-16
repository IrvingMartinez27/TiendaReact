import api from './api.js';

export const fetchShiftPreviewRequest = async ({ signal } = {}) => {
  const { data } = await api.get('/shift-closures/preview', { signal });
  return data.preview;
};

export const closeShiftRequest = async ({ nextShiftCash, periodStart }) => {
  // El cierre espera la predicción de IA (el servidor corta a los 20 s).
  const { data } = await api.post(
    '/shift-closures',
    { nextShiftCash, periodStart },
    { timeout: 30000 }
  );
  return { closure: data.closure, prediction: data.prediction };
};
