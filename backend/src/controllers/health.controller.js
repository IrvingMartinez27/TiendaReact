import { getDbStatus } from '../config/db.js';
import { env } from '../config/env.js';

export const getHealth = (_req, res) => {
  const database = getDbStatus();

  res.status(200).json({
    ok: true,
    status: 'ok',
    service: 'tienda-api',
    environment: env.nodeEnv,
    locale: 'es-MX',
    currency: 'MXN',
    database,
    timestamp: new Date().toISOString(),
  });
};
