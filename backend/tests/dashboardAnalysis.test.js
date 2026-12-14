import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { analyzeDashboard } from '../src/services/dashboardAnalysis.service.js';
import { signToken } from '../src/utils/jwt.js';

const TEST_JWT_SECRET = 'secreto_de_pruebas_jwt_tienda_2026_super_seguro';
const NOW = new Date(2026, 11, 13, 12, 0, 0);
const ANALYSIS = {
  alerts: [{ title: 'Stock bajo', detail: 'Quedan 2 piezas de frijol.' }],
  providerSuggestions: [{ provider: 'Granos SA', suggestion: 'Pide en preventa el lunes.' }],
  promotions: [],
};
const silent = { warn: () => {} };

const repository = {
  getDailySales: async () => [
    { date: '2026-12-11', total: 100, transactions: 2 },
    { date: '2026-12-12', total: 200, transactions: 3 },
  ],
  getProductSales: async () => [{ productId: 'p1', name: 'Frijol', quantity: 8, revenue: 240 }],
  getCatalogForAnalysis: async () => [
    {
      id: 'p1',
      name: 'Frijol',
      stock: 2,
      minStock: 5,
      unit: 'pieza',
      cost: 20,
      salePrice: 30,
      provider: { name: 'Granos SA', presaleDays: ['lunes'], deliveryDays: ['martes'] },
    },
  ],
};

const reply = (body, status = 200) => async () =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const okReply = reply({
  stop_reason: 'end_turn',
  content: [
    { type: 'thinking', thinking: '', signature: 'x' },
    { type: 'text', text: JSON.stringify(ANALYSIS) },
  ],
});

const run = (options) =>
  analyzeDashboard(
    { now: NOW },
    {
      repository,
      apiKey: 'clave-de-prueba',
      model: 'claude-haiku-5-5',
      timeoutMs: 1000,
      logger: silent,
      fetchImpl: okReply,
      ...options,
    }
  );

test('Análisis correcto: envía versión y modelo, sin temperature, y lee el bloque de texto', async () => {
  let sent;
  const result = await run({
    fetchImpl: async (url, init) => {
      sent = { url, headers: init.headers, body: JSON.parse(init.body) };
      return okReply();
    },
  });

  assert.equal(result.available, true);
  assert.deepEqual(result.analysis, ANALYSIS);
  assert.equal(sent.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(sent.headers['anthropic-version'], '2026-10-21');
  assert.equal(sent.headers['x-api-key'], 'clave-de-prueba');
  assert.equal(sent.body.model, 'claude-haiku-5-5');
  assert.equal(sent.body.output_config.format.type, 'json_schema');
  assert.equal('temperature' in sent.body, false);
});

test('RF-11: sin ANTHROPIC_API_KEY responde controlado sin llamar a la IA', async () => {
  let called = false;
  const result = await run({
    apiKey: '',
    fetchImpl: async () => {
      called = true;
    },
  });

  assert.equal(result.available, false);
  assert.equal(result.reason, 'MISSING_API_KEY');
  assert.equal(result.analysis, null);
  assert.equal(called, false);
});

test('RF-11: historial menor a 2 días responde controlado', async () => {
  const result = await run({
    repository: {
      ...repository,
      getDailySales: async () => [{ date: '2026-12-12', total: 200, transactions: 3 }],
    },
  });

  assert.equal(result.reason, 'INSUFFICIENT_HISTORY');
});

test('RF-11: error HTTP, timeout, rechazo y JSON inválido no lanzan excepción', async () => {
  const timeout = async () => {
    const error = new Error('timeout');
    error.name = 'TimeoutError';
    throw error;
  };

  const cases = [
    [reply({ error: { type: 'overloaded_error', message: 'x' } }, 529), 'AI_SERVICE_ERROR'],
    [timeout, 'AI_TIMEOUT'],
    [reply({ stop_reason: 'refusal', content: [] }), 'AI_INVALID_RESPONSE'],
    [
      reply({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'no es json' }] }),
      'AI_INVALID_RESPONSE',
    ],
  ];

  for (const [fetchImpl, reason] of cases) {
    const result = await run({ fetchImpl });
    assert.equal(result.available, false);
    assert.equal(result.reason, reason);
    assert.ok(result.message);
  }
});

test('POST /api/dashboard/analysis: 401 sin token, 403 cajero y 200 admin', async () => {
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    dashboardOptions: {
      repository,
      jwtSecret: TEST_JWT_SECRET,
      now: () => NOW,
      ai: { apiKey: 'clave-de-prueba', fetchImpl: okReply },
    },
  });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const url = `http://127.0.0.1:${server.address().port}/api/dashboard/analysis`;

  const post = async (role) => {
    const headers = role
      ? {
          Authorization: `Bearer ${await signToken(
            { sub: '507f1f77bcf86cd799439011', role },
            { secret: TEST_JWT_SECRET, expiresIn: '1h' }
          )}`,
        }
      : {};
    return fetch(url, { method: 'POST', headers });
  };

  try {
    assert.equal((await post()).status, 401);
    assert.equal((await post('cajero')).status, 403);

    const res = await post('admin');
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.available, true);
    assert.deepEqual(body.analysis, ANALYSIS);
  } finally {
    server.close();
  }
});
