import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_LABELS = {
  0: 'desconectado',
  1: 'conectado',
  2: 'conectando',
  3: 'desconectando',
};

export const getDbStatus = () => {
  const readyState = mongoose.connection.readyState;

  return {
    connected: readyState === 1,
    state: READY_STATE_LABELS[readyState] || 'desconocido',
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
  };
};

export const connectDB = async (uri = env.mongoUri) => {
  if (!uri) {
    throw new Error('No se configuró la variable de entorno MONGO_URI.');
  }

  mongoose.set('strictQuery', true);
  mongoose.set('sanitizeFilter', true);

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  return connection;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
