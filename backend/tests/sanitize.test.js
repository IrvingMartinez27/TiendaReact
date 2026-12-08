import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';

const startSanitizeTestServer = async () => {
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    registerExtraRoutes: (expressApp) => {
      expressApp.post('/api/_test/echo', (req, res) => {
        res.status(200).json({ body: req.body, query: req.query });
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

test('Middleware sanitizeNoSql elimina operadores MongoDB ($ y .) y claves peligrosas en body y query', async () => {
  const { server, baseUrl } = await startSanitizeTestServer();

  try {
    const res = await fetch(`${baseUrl}/api/_test/echo?search=leche&filter[$gt]=0&a.b=1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Leche entera',
        email: { $ne: null, valid: 'ok' },
        $where: 'sleep(5000)',
        'role.admin': true,
      }),
    });
    const data = await res.json();

    assert.equal(res.status, 200);
    assert.equal(data.body.name, 'Leche entera');
    assert.equal(data.body.$where, undefined);
    assert.equal(data.body['role.admin'], undefined);
    assert.deepEqual(data.body.email, { valid: 'ok' });
    assert.equal(data.query.search, 'leche');
    assert.deepEqual(data.query.filter, {});
    assert.equal(data.query['a.b'], undefined);
  } finally {
    server.close();
  }
});

test('POST /api/auth/login bloquea intento de NoSQL Injection con HTTP 422 sin emitir token', async () => {
  const { server, baseUrl } = await startSanitizeTestServer();

  try {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: { $ne: null },
        password: { $gt: '' },
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 422);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
    assert.equal(body.token, undefined);
  } finally {
    server.close();
  }
});
