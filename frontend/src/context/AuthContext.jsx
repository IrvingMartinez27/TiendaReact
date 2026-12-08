import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearStoredSession,
  getStoredToken,
  getStoredUser,
  registerUnauthorizedHandler,
  setStoredSession,
} from '../services/api.js';
import {
  fetchCurrentUserRequest,
  loginRequest,
  logoutRequest,
} from '../services/auth.service.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [isCheckingSession, setIsCheckingSession] = useState(() => Boolean(getStoredToken()));
  const [sessionNotice, setSessionNotice] = useState('');

  const clearSession = useCallback((notice = '') => {
    clearStoredSession();
    setToken(null);
    setUser(null);
    setSessionNotice(notice);
  }, []);

  useEffect(() => {
    const unregister = registerUnauthorizedHandler((apiError) => {
      clearSession(
        apiError?.message || 'Tu sesión expiró o dejó de ser válida. Inicia sesión nuevamente.'
      );
    });

    return unregister;
  }, [clearSession]);

  useEffect(() => {
    let active = true;

    const verifyStoredSession = async () => {
      const currentToken = getStoredToken();
      if (!currentToken) {
        if (active) setIsCheckingSession(false);
        return;
      }

      try {
        const freshUser = await fetchCurrentUserRequest();
        if (!active) return;
        setUser(freshUser);
        setStoredSession({ token: currentToken, user: freshUser });
      } catch {
        if (!active) return;
        clearSession('Tu sesión expiró. Inicia sesión nuevamente.');
      } finally {
        if (active) setIsCheckingSession(false);
      }
    };

    verifyStoredSession();

    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginRequest({ email, password });
    setStoredSession({ token: data.token, user: data.user });
    setToken(data.token);
    setUser(data.user);
    setSessionNotice('');
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await logoutRequest();
      }
    } catch {
      // Logout en cliente siempre limpia el token aunque el servidor no responda
    } finally {
      clearSession('');
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === 'admin',
      isCajero: user?.role === 'cajero',
      isCheckingSession,
      sessionNotice,
      clearSessionNotice: () => setSessionNotice(''),
      login,
      logout,
    }),
    [token, user, isCheckingSession, sessionNotice, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  }
  return context;
};
