import api from './api.js';

export const fetchShiftPreviewRequest = async ({ signal } = {}) => {
  const { data } = await api.get('/shift-closures/preview', { signal });
  return data.preview;
};

export const closeShiftRequest = async ({ nextShiftCash, periodStart }) => {
  const { data } = await api.post('/shift-closures', { nextShiftCash, periodStart });
  return { closure: data.closure, prediction: data.prediction };
};
