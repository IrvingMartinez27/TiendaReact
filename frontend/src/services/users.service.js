import api from './api.js';

export const fetchUsers = async ({ page = 1, limit = 10, search = '', role = '', active = '' } = {}) => {
  const params = { page, limit };

  if (search.trim()) params.search = search.trim();
  if (role) params.role = role;
  if (active !== '') params.active = active;

  const { data } = await api.get('/users', { params });
  return data;
};

export const createUser = async ({ name, email, password, role }) => {
  const { data } = await api.post('/users', { name, email, password, role });
  return data;
};

export const updateUser = async (id, payload) => {
  const { data } = await api.put(`/users/${id}`, payload);
  return data;
};

export const updateUserStatus = async (id, active) => {
  const { data } = await api.patch(`/users/${id}/status`, { active });
  return data;
};
