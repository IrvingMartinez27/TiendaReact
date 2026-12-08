import { AppError } from '../middlewares/errorHandler.js';
import { loginRateLimiter } from '../middlewares/loginRateLimiter.js';
import { authenticateCredentials, getActiveUserProfile } from '../services/auth.service.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createAuthController = ({
  rateLimiter = loginRateLimiter,
  userRepository,
  jwtSecret,
  jwtExpiresIn,
} = {}) => {
  const login = asyncHandler(async (req, res) => {
    try {
      const result = await authenticateCredentials(req.body, {
        userRepository,
        jwtSecret,
        jwtExpiresIn,
      });

      rateLimiter.reset(req);

      return res.status(200).json({
        ok: true,
        message: 'Inicio de sesión exitoso.',
        ...result,
      });
    } catch (error) {
      if (error?.code === 'INVALID_CREDENTIALS') {
        const state = rateLimiter.recordFailure(req);

        if (state.locked) {
          res.set('Retry-After', String(state.retryAfterSeconds));
          throw new AppError(
            `Has superado el límite de ${rateLimiter.maxAttempts} intentos fallidos. Intenta nuevamente en ${state.retryAfterSeconds} segundos.`,
            429,
            'LOGIN_RATE_LIMITED',
            [{ field: 'login', message: `Bloqueo temporal activo (${state.retryAfterSeconds}s).` }]
          );
        }

        throw new AppError(
          `Correo electrónico o contraseña incorrectos. Te quedan ${state.remainingAttempts} intento(s).`,
          401,
          'INVALID_CREDENTIALS',
          [{ field: 'login', message: `Intentos restantes: ${state.remainingAttempts}` }]
        );
      }

      throw error;
    }
  });

  const me = asyncHandler(async (req, res) => {
    const user = await getActiveUserProfile(req.user.id, { userRepository });
    return res.status(200).json({ ok: true, user });
  });

  const logout = asyncHandler(async (_req, res) =>
    res.status(200).json({
      ok: true,
      message: 'Sesión cerrada correctamente.',
    })
  );

  const verifyAdminAccess = asyncHandler(async (req, res) =>
    res.status(200).json({
      ok: true,
      message: 'Acceso de administrador verificado.',
      user: req.user,
    })
  );

  return { login, me, logout, verifyAdminAccess };
};
