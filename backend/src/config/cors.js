import { env } from './env.js';
import { AppError } from '../middlewares/errorHandler.js';

export const createCorsOptions = (allowedOrigins = env.corsOrigins) => ({
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(
      new AppError(
        `Origen no autorizado por la política CORS: ${origin}`,
        403,
        'CORS_NOT_ALLOWED'
      )
    );
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});

export default createCorsOptions;
