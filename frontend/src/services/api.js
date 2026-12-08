import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
export const TOKEN_STORAGE_KEY = 'tienda_jwt_token';
export const USER_STORAGE_KEY = 'tienda_auth_user';

let unauthorizedHandler = null;

export const getStoredToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);

export const setStoredSession = ({ token, user }) => {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
  if (user) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  }
};

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const clearStoredSession = () => {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
};

export const registerUnauthorizedHandler = (callback) => {
  unauthorizedHandler = callback;
  return () => {
    if (unauthorizedHandler === callback) {
      unauthorizedHandler = null;
    }
  };
};

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isLoginEndpoint = requestUrl.includes('/auth/login');

    if (status === 401 && !isLoginEndpoint) {
      clearStoredSession();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler(error?.response?.data?.error);
      } else if (window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }

    return Promise.reject(error);
  }
);

export const fetchHealth = async () => {
  const { data } = await api.get('/health');
  return data;
};

export default api;
