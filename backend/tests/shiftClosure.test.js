import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

const TEST_JWT_SECRET = 'secreto_de_pruebas_jwt_corte_turno_2026_super_seguro';
const ADMIN_ID = '507f1f77bcf86cd799439011';

const makeToken = (role = 'admin') =>
  jwt.sign(
    {
      sub: role === 'admin' ? ADMIN_ID : '507f1f77bcf86cd799439012',
      email: role === 'admin' ? 'admin@tienda.mx' : 'cajero@tienda.mx',
      role,
      name: role === 'admin' ? 'Admin Prueba' : 'Cajero Prueba',
    },
    TEST_JWT_SECRET,
    { expiresIn: '1h' }
  );

const at = (hours, minutes = 0) => {
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const product = (name) => ({ id: new mongoose.Types.ObjectId().toString(), name });
const REFRESCO = product('Refresco');
const GALLETAS = product('Galletas');
const PAN = product('Pan');
const LECHE = product('Leche');

const sale = (createdAt, items, { cash = 0, card = 0 } = {}) => {
  const lines = items.map(([p, quantity, unitPrice, unitCost]) => ({
    product: p.id,
    name: p.name,
    quantity,
    unitPrice,
    unitCost,
    subtotal: quantity * unitPrice,
  }));
  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
  return {
    createdAt,
    items: lines,
    total,
    payment: { cash: cash || (card ? 0 : total), card },
  };
};

const createInMemoryShiftRepository = (sales = []) => {
  const closures = [];
  const inRange = ({ from, to }) =>
    sales.filter((s) => s.createdAt >= from && s.createdAt < to);

  return {
    sales,
    closures,
    async findLastClosure() {
      return [...closures].sort((a, b) => b.periodEnd - a.periodEnd)[0] || null;
    },
    async getSalesSummary(range) {
      const list = inRange(range);
      return list.reduce(
        (acc, s) => ({
          salesCount: acc.salesCount + 1,
          productsSold: acc.productsSold + s.items.reduce((n, i) => n + i.quantity, 0),
          cashTotal: acc.cashTotal + s.payment.cash,
          cardTotal: acc.cardTotal + s.payment.card,
          totalRevenue: acc.totalRevenue + s.total,
          totalCost: acc.totalCost + s.items.reduce((n, i) => n + i.quantity * i.unitCost, 0),
        }),
        { salesCount: 0, productsSold: 0, cashTotal: 0, cardTotal: 0, totalRevenue: 0, totalCost: 0 }
      );
    },
    async getTopProducts(range, limit) {
      const byProduct = new Map();
      for (const s of inRange(range)) {
        for (const item of s.items) {
          const current = byProduct.get(item.product) || {
            product: item.product,
            name: item.name,
            quantity: 0,
            revenue: 0,
          };
          current.quantity += item.quantity;
          current.revenue += item.subtotal;
          byProduct.set(item.product, current);
        }
      }
      return [...byProduct.values()]
        .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
        .slice(0, limit);
    },
    async create(data) {
      const doc = {
        _id: new mongoose.Types.ObjectId().toString(),
        ...data,
        createdAt: new Date().toISOString(),
      };
      closures.push(doc);
      return doc;
    },
    async updatePrediction(id, aiPrediction) {
      const doc = closures.find((c) => c._id === id);
      if (!doc) return null;
      doc.aiPrediction = aiPrediction;
      return doc;
    },
  };
};

const startShiftTestServer = async ({ sales = [], predictNextDay, clock } = {}) => {
  const repository = createInMemoryShiftRepository(sales);
  const state = { now: clock || at(14) };
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    authOptions: { jwtSecret: TEST_JWT_SECRET },
    shiftClosuresOptions: { repository, predictNextDay, now: () => state.now },
  });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}`, repository, state });
    });
  });
};

const adminHeaders = () => ({
  Authorization: `Bearer ${makeToken('admin')}`,
  'Content-Type': 'application/json',
});

const getPreview = async (baseUrl) => {
  const res = await fetch(`${baseUrl}/api/shift-closures/preview`, { headers: adminHeaders() });
  assert.equal(res.status, 200);
  return (await res.json()).preview;
};

const postClose = (baseUrl, body) =>
  fetch(`${baseUrl}/api/shift-closures`, {
    method: 'POST',
    headers: adminHeaders(),
    body: JSON.stringify(body),
  });

const TODAY_SALES = () => [
  sale(at(9), [[REFRESCO, 3, 20, 12], [PAN, 1, 15, 8]]),
  sale(at(10), [[GALLETAS, 2, 18, 11]], { card: 36 }),
  sale(at(11), [[REFRESCO, 2, 20, 12], [LECHE, 1, 30, 22]], { cash: 40, card: 30 }),
  sale(at(12), [[PAN, 4, 15, 8]]),
];

test('/api/shift-closures exige JWT (401) y es solo para admin (403 cajero) (RF-10)', async () => {
  const { server, baseUrl } = await startShiftTestServer();

  try {
    const unauth = await fetch(`${baseUrl}/api/shift-closures/preview`);
    assert.equal(unauth.status, 401);

    const cajeroHeaders = { Authorization: `Bearer ${makeToken('cajero')}` };
    const [previewForbidden, closeForbidden] = await Promise.all([
      fetch(`${baseUrl}/api/shift-closures/preview`, { headers: cajeroHeaders }),
      fetch(`${baseUrl}/api/shift-closures`, { method: 'POST', headers: cajeroHeaders }),
    ]);
    assert.equal(previewForbidden.status, 403);
    assert.equal(closeForbidden.status, 403);
  } finally {
    server.close();
  }
});

test('Preview sin cortes previos consolida desde las 00:00 con métricas, ganancias y Top 3', async () => {
  const yesterday = new Date(at(20));
  yesterday.setDate(yesterday.getDate() - 1);
  const sales = [sale(yesterday, [[LECHE, 9, 30, 22]]), ...TODAY_SALES()];
  const { server, baseUrl } = await startShiftTestServer({ sales });

  try {
    const preview = await getPreview(baseUrl);

    assert.equal(new Date(preview.periodStart).getTime(), at(0).getTime());
    assert.equal(new Date(preview.periodEnd).getTime(), at(14).getTime());
    assert.equal(preview.lastClosureAt, null);
    assert.equal(preview.salesCount, 4);
    assert.equal(preview.productsSold, 13);
    assert.equal(preview.totalRevenue, 241);
    assert.equal(preview.cashTotal, 175);
    assert.equal(preview.cardTotal, 66);
    assert.equal(preview.totalCost, 144);
    assert.equal(preview.grossProfit, 241);
    assert.equal(preview.netProfit, 97);
    assert.deepEqual(
      preview.topProducts.map((p) => [p.name, p.quantity, p.revenue]),
      [
        ['Refresco', 5, 100],
        ['Pan', 5, 75],
        ['Galletas', 2, 36],
      ]
    );
  } finally {
    server.close();
  }
});

test('POST guarda el corte y varios cortes el mismo día no duplican ventas (RF-10)', async () => {
  const { server, baseUrl, repository, state } = await startShiftTestServer({
    sales: TODAY_SALES(),
    clock: at(10, 30),
  });

  try {
    const firstPreview = await getPreview(baseUrl);
    assert.equal(firstPreview.salesCount, 2);

    const firstRes = await postClose(baseUrl, {
      nextShiftCash: 500,
      periodStart: firstPreview.periodStart,
    });
    assert.equal(firstRes.status, 201);
    const first = await firstRes.json();
    assert.equal(first.closure.salesCount, 2);
    assert.equal(first.closure.nextShiftCash, 500);
    assert.equal(first.closure.closedBy, ADMIN_ID);
    assert.equal(repository.closures.length, 1);

    state.now = at(14);
    const secondPreview = await getPreview(baseUrl);
    assert.equal(new Date(secondPreview.periodStart).getTime(), at(10, 30).getTime());
    assert.equal(secondPreview.salesCount, 2);
    assert.equal(secondPreview.totalRevenue, 130);
    assert.equal(first.closure.totalRevenue + secondPreview.totalRevenue, 241);

    const secondRes = await postClose(baseUrl, { nextShiftCash: '350.5' });
    assert.equal(secondRes.status, 201);
    assert.equal((await secondRes.json()).closure.nextShiftCash, 350.5);
    assert.equal(repository.closures.length, 2);

    const emptyPreview = await getPreview(baseUrl);
    assert.equal(emptyPreview.salesCount, 0);
    assert.equal(emptyPreview.totalRevenue, 0);
    assert.deepEqual(emptyPreview.topProducts, []);
  } finally {
    server.close();
  }
});

test('POST valida el efectivo del siguiente turno (422) y rechaza un periodo desactualizado (409)', async () => {
  const { server, baseUrl, repository } = await startShiftTestServer({ sales: TODAY_SALES() });

  try {
    for (const nextShiftCash of [undefined, -1, 'abc', null, { $gt: 0 }]) {
      const res = await postClose(baseUrl, { nextShiftCash });
      assert.equal(res.status, 422, `nextShiftCash ${JSON.stringify(nextShiftCash)} debe rechazarse`);
      assert.equal((await res.json()).error.code, 'VALIDATION_ERROR');
    }

    const zero = await postClose(baseUrl, { nextShiftCash: 0 });
    assert.equal(zero.status, 201);

    const stale = await postClose(baseUrl, {
      nextShiftCash: 100,
      periodStart: at(0).toISOString(),
    });
    assert.equal(stale.status, 409);
    assert.equal((await stale.json()).error.code, 'SHIFT_PERIOD_CHANGED');
    assert.equal(repository.closures.length, 1);
  } finally {
    server.close();
  }
});

test('Si la IA falla el corte se guarda igual con respuesta controlada (RF-11)', async () => {
  const failing = await startShiftTestServer({
    sales: TODAY_SALES(),
    predictNextDay: async () => {
      throw new Error('timeout de Anthropic');
    },
  });

  try {
    const res = await postClose(failing.baseUrl, { nextShiftCash: 200 });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.prediction.available, false);
    assert.ok(body.prediction.reason.length > 0);
    assert.equal(failing.repository.closures.length, 1);
  } finally {
    failing.server.close();
  }

  const working = await startShiftTestServer({
    sales: TODAY_SALES(),
    predictNextDay: async ({ closure }) => ({
      available: true,
      summary: `Mañana se esperan ventas similares a ${closure.totalRevenue}.`,
      estimatedSales: 280.456,
      reason: '',
    }),
  });

  try {
    const res = await postClose(working.baseUrl, { nextShiftCash: 200 });
    const body = await res.json();
    assert.equal(body.prediction.available, true);
    assert.equal(body.prediction.estimatedSales, 280.46);
    assert.equal(working.repository.closures[0].aiPrediction.available, true);
  } finally {
    working.server.close();
  }
});
