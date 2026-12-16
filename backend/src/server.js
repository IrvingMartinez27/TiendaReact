import './models/index.js';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env, validateEnv } from './config/env.js';

const startServer = async () => {
  validateEnv();

  try {
    await connectDB();
    console.log('[DB] Conexión establecida con MongoDB.');
  } catch (error) {
    console.error(`[DB] Error al conectar con MongoDB: ${error.message}`);
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log(
      `[API] Servidor Tienda escuchando en http://localhost:${env.port} (${env.nodeEnv})`
    );
    console.log(`[CORS] Orígenes permitidos: ${env.corsOrigins.join(', ')}`);
  });

  const shutdown = async (signal) => {
    console.log(`[API] Señal ${signal} recibida. Cerrando servidor...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

startServer();
