import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';

const getJwtSecret = (overrideSecret) => {
  const secret = overrideSecret ?? env.jwtSecret;

  if (!secret) {
    throw new AppError(
      'No se configuró JWT_SECRET en las variables de entorno.',
      500,
      'JWT_CONFIG_ERROR'
    );
  }

  return secret;
};

export const signToken = (payload, { secret, expiresIn = env.jwtExpiresIn } = {}) =>
  new Promise((resolve, reject) => {
    try {
      const signingKey = getJwtSecret(secret);
      jwt.sign(payload, signingKey, { expiresIn }, (err, token) => {
        if (err) {
          return reject(err);
        }
        return resolve(token);
      });
    } catch (error) {
      reject(error);
    }
  });

export const verifyToken = (token, { secret } = {}) =>
  new Promise((resolve, reject) => {
    try {
      const signingKey = getJwtSecret(secret);
      jwt.verify(token, signingKey, (err, decoded) => {
        if (err) {
          return reject(err);
        }
        return resolve(decoded);
      });
    } catch (error) {
      reject(error);
    }
  });
