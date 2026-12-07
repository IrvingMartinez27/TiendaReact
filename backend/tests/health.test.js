import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';

const startTestServer = async (app) =>
  new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });

test('GET /api/health responde HTTP 200 con metadatos del servicio en es-MX', async () => {
  const app = createApp({ corsOrigins: ['http://localhost:5173'] });
  const { server, baseUrl } = await startTestServer(app);

  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.equal(body.ok, true);
    assert.equal(body.status, 'ok');
    assert.equal(body.locale, 'es-MX');
    assert.equal(body.currency, 'MXN');
    assert.equal(typeof body.database?.state, 'string');
  } finally {
    server.close();
  }
});

test('CORS restringido rechaza origenes no permitidos con HTTP 403', async () => {
  const app = createApp({ corsOrigins: ['http://localhost:5173'] });
  const { server, baseUrl } = await startTestServer(app);

  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://sitio-no-autorizado.example' },
    });
    const body = await res.json();

    assert.equal(res.status, 403);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, 'CORS_NOT_ALLOWED');
    assert.equal(body.error.stack, undefined);
  } finally {
    server.close();
  }
});
