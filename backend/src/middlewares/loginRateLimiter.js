import { AppError } from './errorHandler.js';

const DEFAULT_MAX_ATTEMPTS = 5;
const DEFAULT_BLOCK_DURATION_MS = 15 * 60 * 1000;

const buildKey = (req) => {
  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (rawEmail) {
    return `email:${rawEmail}`;
  }
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  return `ip:${ip}`;
};

export const createLoginRateLimiter = ({
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
  blockDurationMs = DEFAULT_BLOCK_DURATION_MS,
} = {}) => {
  const attemptsStore = new Map();

  const getRecord = (key) => {
    const record = attemptsStore.get(key);
    if (!record) return null;

    if (record.blockedUntil && Date.now() >= record.blockedUntil) {
      attemptsStore.delete(key);
      return null;
    }

    return record;
  };

  const middleware = (req, res, next) => {
    const key = buildKey(req);
    const record = getRecord(key);

    if (record?.blockedUntil && Date.now() < record.blockedUntil) {
      const retryAfterSeconds = Math.max(1, Math.ceil((record.blockedUntil - Date.now()) / 1000));
      res.set('Retry-After', String(retryAfterSeconds));

      return next(
        new AppError(
          `Demasiados intentos fallidos de inicio de sesión. Intenta nuevamente en ${retryAfterSeconds} segundos.`,
          429,
          'LOGIN_RATE_LIMITED',
          [{ field: 'login', message: `Bloqueo temporal activo (${retryAfterSeconds}s).` }]
        )
      );
    }

    return next();
  };

  const recordFailure = (req) => {
    const key = buildKey(req);
    const current = getRecord(key) || { count: 0, blockedUntil: null };
    const nextCount = current.count + 1;

    if (nextCount >= maxAttempts) {
      const blockedUntil = Date.now() + blockDurationMs;
      attemptsStore.set(key, { count: nextCount, blockedUntil });
      const retryAfterSeconds = Math.max(1, Math.ceil(blockDurationMs / 1000));
      return { locked: true, attempts: nextCount, remainingAttempts: 0, retryAfterSeconds };
    }

    attemptsStore.set(key, { count: nextCount, blockedUntil: null });
    return {
      locked: false,
      attempts: nextCount,
      remainingAttempts: maxAttempts - nextCount,
      retryAfterSeconds: 0,
    };
  };

  const reset = (req) => {
    attemptsStore.delete(buildKey(req));
  };

  const clearAll = () => {
    attemptsStore.clear();
  };

  return {
    middleware,
    recordFailure,
    reset,
    clearAll,
    maxAttempts,
    blockDurationMs,
  };
};

export const loginRateLimiter = createLoginRateLimiter();
