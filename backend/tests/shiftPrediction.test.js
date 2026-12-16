import assert from 'node:assert/strict';
import test from 'node:test';
import { predictShiftSales } from '../src/services/shiftPrediction.service.js';

const NOW = new Date(2026, 11, 14, 20, 0, 0);
const repository = {
  getDailySales: async () => [
    { date: '2026-12-12', total: 900, transactions: 12 },
    { date: '2026-12-13', total: 1100, transactions: 15 },
  ],
};
const closure = { totalRevenue: 500, salesCount: 6, topProducts: [{ name: 'Frijol', quantity: 3 }] };

const okReply = async () =>
  new Response(
    JSON.stringify({
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: '{"estimatedSales":1050.5,"summary":"Tendencia estable."}' }],
    }),
    { status: 200 }
  );

const run = (options) =>
  predictShiftSales(
    { closure, now: NOW },
    {
      repository,
      apiKey: 'clave-de-prueba',
      model: 'claude-haiku-5-5',
      timeoutMs: 1000,
      fetchImpl: okReply,
      logger: { warn: () => {} },
      ...options,
    }
  );

test('RF-10: predicción IA del día siguiente con el contrato del corte', async () => {
  assert.deepEqual(await run(), {
    available: true,
    estimatedSales: 1050.5,
    summary: 'Tendencia estable.',
    reason: '',
  });
});

test('RF-11: predicción controlada sin clave, sin historial o con la IA caída', async () => {
  const cases = [
    { apiKey: '' },
    { repository: { getDailySales: async () => [] } },
    { fetchImpl: async () => new Response('{}', { status: 500 }) },
  ];

  for (const options of cases) {
    const result = await run(options);
    assert.equal(result.available, false);
    assert.equal(result.estimatedSales, null);
    assert.ok(result.reason);
  }
});
