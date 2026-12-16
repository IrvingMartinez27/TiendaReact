import api from './api.js';

export const fetchDebtorsRequest = async ({ page = 1, limit, signal } = {}) => {
  const { data } = await api.get('/debtors', { params: { page, limit }, signal });
  return data;
};

export const createDebtorRequest = async ({ name, amount, notes }) => {
  const { data } = await api.post('/debtors', { name, amount, notes });
  return data.debtor;
};

export const payDebtorRequest = async (debtorId) => {
  const { data } = await api.patch(`/debtors/${debtorId}/pay`);
  return data.debtor;
};
