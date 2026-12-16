import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { buildDateRanges, getDashboardMetrics } from '../src/services/dashboard.service.js';
import { signToken } from '../src/utils/jwt.js';

const TEST_JWT_SECRET = 'secreto_de_pruebas_jwt_tienda_2026_super_seguro';
// Miércoles 9 de diciembre de 2026, 15:30 hora local
const FIXED_NOW = new Date(2026, 11, 9, 15, 30, 0);

const FINANCIAL_KEYS = [
  'grossRevenue',
  'costs',
  'realProfit',
  'averageTicket',
  'cash',
  'card',
  'inventoryValue',
  'topProduct',
  'week',
  'month',
];

const createInMemoryRepository = () => {
  const calls = { getSalesSummary: [] };

  return {
    calls,
    getSalesSummary: async (range) => {
      calls.getSalesSummary.push(range);
      return { revenue: 1250.456, cost: 800.1, cash: 900.25, card: 350.206, transactions: 4 };
    },
    getDailySales: async () => [
      { date: '2026-12-07', total: 300.555, transactions: 2 },
      { date: '2026-12-09', total: 1250.456, transactions: 4 },
    ],
    getTopProduct: async () => ({
      productId: '507f1f77bcf86cd799439099',
      name: 'Refresco 600 ml',
      quantity: 18,
      revenue: 324.004,
    }),
    getLowStockProducts: async () => [
      { id: 'p1', name: 'Frijol 1 kg', stock: 2, minStock: 5, unit: 'pieza', cost: 20 },
    ],
    getInventoryValue: async () => 15432.789,
  };
};

const startDashboardTestServer = async ({ repository = createInMemoryRepository() } = {}) => {
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    dashboardOptions: { repository, jwtSecret: TEST_JWT_SECRET, now: () => FIXED_NOW },
  });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
};

const tokenFor = (role) =>
  signToken(
    { sub: '507f1f77bcf86cd799439011', email: `${role}@tienda.mx`, role, name: role },
    { secret: TEST_JWT_SECRET, expiresIn: '1h' }
  );

const getMetrics = (baseUrl, token) =>
  fetch(`${baseUrl}/api/dashboard/metrics`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

test('GET /api/dashboard/metrics sin token responde HTTP 401 (RF-1, RF-2)', async () => {
  const { server, baseUrl } = await startDashboardTestServer();

  try {
    const res = await getMetrics(baseUrl);
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, 'TOKEN_MISSING');
  } finally {
    server.close();
  }
});

test('GET /api/dashboard/metrics con rol desconocido responde HTTP 403', async () => {
  const { server, baseUrl } = await startDashboardTestServer();

  try {
    const res = await getMetrics(baseUrl, await tokenFor('invitado'));
    assert.equal(res.status, 403);
  } finally {
    server.close();
  }
});

test('Admin recibe todos los paneles financieros redondeados a 2 decimales (RF-2)', async () => {
  const { server, baseUrl } = await startDashboardTestServer();

  try {
    const res = await getMetrics(baseUrl, await tokenFor('admin'));
    const { ok, metrics } = await res.json();

    assert.equal(res.status, 200);
    assert.equal(ok, true);
    assert.equal(metrics.role, 'admin');
    assert.equal(metrics.currency, 'MXN');
    assert.deepEqual(metrics.today, {
      grossRevenue: 1250.46,
      costs: 800.1,
      realProfit: 450.36,
      transactions: 4,
      averageTicket: 312.62,
      cash: 900.25,
      card: 350.21,
    });
    assert.deepEqual(metrics.week, { sales: 1250.46, transactions: 4 });
    assert.deepEqual(metrics.month, { sales: 1250.46, transactions: 4 });
    assert.equal(metrics.inventoryValue, 15432.79);
    assert.deepEqual(metrics.topProduct, {
      productId: '507f1f77bcf86cd799439099',
      name: 'Refresco 600 ml',
      quantity: 18,
      revenue: 324,
    });
    assert.equal(metrics.stockAlerts.length, 1);
    assert.equal(metrics.stockAlerts[0].cost, undefined);
  } finally {
    server.close();
  }
});

test('Cajero recibe solo la vista operativa sin costos, ganancias ni datos financieros (RF-2)', async () => {
  const { server, baseUrl } = await startDashboardTestServer();

  try {
    const res = await getMetrics(baseUrl, await tokenFor('cajero'));
    const { metrics } = await res.json();

    assert.equal(res.status, 200);
    assert.equal(metrics.role, 'cajero');
    assert.deepEqual(metrics.today, { sales: 1250.46, transactions: 4 });
    assert.equal(metrics.last7Days.length, 7);
    assert.deepEqual(metrics.stockAlerts, [
      { id: 'p1', name: 'Frijol 1 kg', stock: 2, minStock: 5, unit: 'pieza' },
    ]);

    const serialized = JSON.stringify(metrics);
    for (const key of FINANCIAL_KEYS) {
      assert.equal(
        serialized.includes(`"${key}"`),
        false,
        `El cajero no debe recibir el campo "${key}"`
      );
    }
  } finally {
    server.close();
  }
});

test('Últimos 7 días incluye hoy y rellena con ceros los días sin ventas', async () => {
  const metrics = await getDashboardMetrics(
    { role: 'cajero', now: FIXED_NOW },
    { repository: createInMemoryRepository() }
  );

  assert.deepEqual(metrics.last7Days, [
    { date: '2026-12-03', total: 0, transactions: 0 },
    { date: '2026-12-04', total: 0, transactions: 0 },
    { date: '2026-12-05', total: 0, transactions: 0 },
    { date: '2026-12-06', total: 0, transactions: 0 },
    { date: '2026-12-07', total: 300.56, transactions: 2 },
    { date: '2026-12-08', total: 0, transactions: 0 },
    { date: '2026-12-09', total: 1250.46, transactions: 4 },
  ]);
});

test('Rangos de fecha: hoy desde 00:00, semana desde lunes y mes desde el día 1', () => {
  const ranges = buildDateRanges(FIXED_NOW);
  const tomorrow = new Date(2026, 11, 10);

  assert.deepEqual(ranges.today, { from: new Date(2026, 11, 9), to: tomorrow });
  assert.deepEqual(ranges.last7Days, { from: new Date(2026, 11, 3), to: tomorrow });
  assert.deepEqual(ranges.week, { from: new Date(2026, 11, 7), to: tomorrow });
  assert.deepEqual(ranges.month, { from: new Date(2026, 11, 1), to: tomorrow });
});

test('Ticket promedio es 0 cuando no hay transacciones (sin división entre cero)', async () => {
  const repository = {
    ...createInMemoryRepository(),
    getSalesSummary: async () => ({ revenue: 0, cost: 0, cash: 0, card: 0, transactions: 0 }),
    getTopProduct: async () => null,
  };

  const metrics = await getDashboardMetrics({ role: 'admin', now: FIXED_NOW }, { repository });

  assert.equal(metrics.today.averageTicket, 0);
  assert.equal(metrics.topProduct, null);
});

test('Sin modelos Sale/Product registrados responde HTTP 503 controlado en es-MX', async () => {
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    dashboardOptions: { jwtSecret: TEST_JWT_SECRET },
  });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address();
    const res = await getMetrics(`http://127.0.0.1:${port}`, await tokenFor('admin'));
    const body = await res.json();

    assert.equal(res.status, 503);
    assert.equal(body.error.code, 'DASHBOARD_DATA_UNAVAILABLE');
  } finally {
    server.close();
  }
});
