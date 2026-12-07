import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

const startErrorTestServer = async () => {
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    registerExtraRoutes: (expressApp) => {
      expressApp.get('/api/_test/cast-error', (_req, _res, next) => {
        const castErr = new mongoose.Error.CastError('ObjectId', 'id-invalido', '_id');
        next(castErr);
      });

      expressApp.get('/api/_test/validation-error', (_req, _res, next) => {
        const validationErr = new mongoose.Error.ValidationError();
        validationErr.addError(
          'email',
          new mongoose.Error.ValidatorError({
            path: 'email',
            message: 'El correo electrónico es obligatorio.',
          })
        );
        next(validationErr);
      });

      expressApp.get('/api/_test/duplicate-error', (_req, _res, next) => {
        const duplicateErr = new Error('E11000 duplicate key error collection');
        duplicateErr.code = 11000;
        duplicateErr.keyPattern = { email: 1 };
        duplicateErr.keyValue = { email: 'admin@tienda.mx' };
        next(duplicateErr);
      });

      expressApp.get('/api/_test/unexpected-error', (_req, _res, next) => {
        next(new Error('Fallo interno sensible con detalles de DB'));
      });
    },
  });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
};

test('Mapea CastError de Mongoose a HTTP 400 en es-MX sin stack trace', async () => {
  const { server, baseUrl } = await startErrorTestServer();

  try {
    const res = await fetch(`${baseUrl}/api/_test/cast-error`);
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, 'INVALID_IDENTIFIER');
    assert.match(body.error.message, /identificador/i);
    assert.equal(body.stack, undefined);
    assert.equal(body.error.stack, undefined);
  } finally {
    server.close();
  }
});

test('Mapea ValidationError de Mongoose a HTTP 422 con detalle de campos', async () => {
  const { server, baseUrl } = await startErrorTestServer();

  try {
    const res = await fetch(`${baseUrl}/api/_test/validation-error`);
    const body = await res.json();

    assert.equal(res.status, 422);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
    assert.equal(Array.isArray(body.error.details), true);
    assert.equal(body.error.details[0].field, 'email');
    assert.equal(body.error.stack, undefined);
  } finally {
    server.close();
  }
});

test('Mapea clave duplicada Mongo 11000 a HTTP 409 en es-MX', async () => {
  const { server, baseUrl } = await startErrorTestServer();

  try {
    const res = await fetch(`${baseUrl}/api/_test/duplicate-error`);
    const body = await res.json();

    assert.equal(res.status, 409);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, 'DUPLICATE_KEY');
    assert.match(body.error.message, /correo electrónico/i);
    assert.equal(body.error.stack, undefined);
  } finally {
    server.close();
  }
});

test('Error no controlado responde HTTP 500 generico sin exponer trazas ni detalles internos', async () => {
  const { server, baseUrl } = await startErrorTestServer();

  try {
    const res = await fetch(`${baseUrl}/api/_test/unexpected-error`);
    const body = await res.json();

    assert.equal(res.status, 500);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, 'INTERNAL_SERVER_ERROR');
    assert.doesNotMatch(body.error.message, /sensible/i);
    assert.equal(body.error.stack, undefined);
  } finally {
    server.close();
  }
});

test('Ruta inexistente responde HTTP 404 controlado en es-MX', async () => {
  const { server, baseUrl } = await startErrorTestServer();

  try {
    const res = await fetch(`${baseUrl}/api/ruta-inexistente`);
    const body = await res.json();

    assert.equal(res.status, 404);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, 'NOT_FOUND');
  } finally {
    server.close();
  }
});
