import dotenv from 'dotenv';

dotenv.config();

const parseCorsOrigins = (rawOrigins) => {
  if (!rawOrigins) {
    return ['http://localhost:5173'];
  }

  return rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const env = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tienda_abarrotes',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
  anthropicTimeoutMs: Number(process.env.ANTHROPIC_TIMEOUT_MS) || 20000,
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
};

export const validateEnv = () => {
  const missing = [];

  if (!env.mongoUri) missing.push('MONGO_URI');
  if (!env.jwtSecret) missing.push('JWT_SECRET');

  if (missing.length > 0 && env.nodeEnv === 'production') {
    throw new Error(
      `Faltan variables de entorno obligatorias en producción: ${missing.join(', ')}`
    );
  }

  return env;
};
