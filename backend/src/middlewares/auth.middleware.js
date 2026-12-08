import asyncHandler from '../utils/asyncHandler.js';
import { verifyToken } from '../utils/jwt.js';
import { AppError } from './errorHandler.js';

const extractBearerToken = (req) => {
  const authHeader = req.headers?.authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }

  const [scheme, token] = authHeader.trim().split(/\s+/);
  if (scheme !== 'Bearer' || !token) {
    return null;
  }

  return token;
};

export const createAuthenticateMiddleware = ({ jwtSecret } = {}) =>
  asyncHandler(async (req, _res, next) => {
    const token = extractBearerToken(req);

    if (!token) {
      throw new AppError(
        'Acceso denegado. Debes iniciar sesión para continuar.',
        401,
        'TOKEN_MISSING'
      );
    }

    const decoded = await verifyToken(token, { secret: jwtSecret });

    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      name: decoded.name,
    };

    return next();
  });

export const authenticate = createAuthenticateMiddleware();

export const requireRole = (...roles) => {
  const allowedRoles = roles.flat().filter(Boolean);

  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError(
          'Acceso denegado. Debes iniciar sesión para continuar.',
          401,
          'UNAUTHENTICATED'
        )
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'No tienes permisos para acceder a este recurso.',
          403,
          'FORBIDDEN'
        )
      );
    }

    return next();
  };
};
