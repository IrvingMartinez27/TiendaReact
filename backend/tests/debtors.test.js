import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

const TEST_JWT_SECRET = 'secreto_de_pruebas_jwt_deudores_2026_super_seguro';

const makeToken = (role = 'cajero') =>
  jwt.sign(
    {
      sub: role === 'admin' ? '507f1f77bcf86cd799439011' : '507f1f77bcf86cd799439012',
      email: role === 'admin' ? 'admin@tienda.mx' : 'cajero@tienda.mx',
      role,
      name: role === 'admin' ? 'Admin Prueba' : 'Cajero Prueba',
    },
    TEST_JWT_SECRET,
    { expiresIn: '1h' }
  );

const createInMemoryDebtorRepository = () => {
  const debtors = [];

  return {
    debtors,
    async findPending({ page = 1, limit = 50 } = {}) {
      const pending = debtors
        .filter((d) => !d.paid)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const start = (page - 1) * limit;
      return {
        items: pending.slice(start, start + limit),
        total: pending.length,
        totalPending: pending.reduce((sum, d) => sum + d.amount, 0),
      };
    },
    async findById(id) {
      return debtors.find((d) => d._id === id) || null;
    },
    async create(data) {
      const now = new Date(Date.now() + debtors.length).toISOString();
      const doc = {
        _id: new mongoose.Types.ObjectId().toString(),
        ...data,
        paid: false,
        paidAt: null,
        createdAt: now,
        updatedAt: now,
      };
      debtors.push(doc);
      return doc;
    },
    async markPaid(id, paidAt) {
      const doc = debtors.find((d) => d._id === id && !d.paid);
      if (!doc) return null;
      doc.paid = true;
      doc.paidAt = paidAt;
      return doc;
    },
  };
};

const startDebtorsTestServer = async () => {
  const debtorRepository = createInMemoryDebtorRepository();
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    authOptions: { jwtSecret: TEST_JWT_SECRET },
    debtorsOptions: { debtorRepository },
  });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}`, debtorRepository });
    });
  });
};

const authHeaders = (role) => ({
  Authorization: `Bearer ${makeToken(role)}`,
  'Content-Type': 'application/json',
});

const postDebtor = (baseUrl, body, role = 'cajero') =>
  fetch(`${baseUrl}/api/debtors`, {
    method: 'POST',
    headers: authHeaders(role),
    body: JSON.stringify(body),
  });

test('/api/debtors exige JWT (401) y permite admin y cajero (RF-6)', async () => {
  const { server, baseUrl } = await startDebtorsTestServer();

  try {
    const unauth = await fetch(`${baseUrl}/api/debtors`);
    assert.equal(unauth.status, 401);

    const [asCajero, asAdmin] = await Promise.all([
      fetch(`${baseUrl}/api/debtors`, { headers: authHeaders('cajero') }),
      fetch(`${baseUrl}/api/debtors`, { headers: authHeaders('admin') }),
    ]);
    assert.equal(asCajero.status, 200);
    assert.equal(asAdmin.status, 200);

    const body = await asCajero.json();
    assert.deepEqual(body.debtors, []);
    assert.equal(body.totalPending, 0);
  } finally {
    server.close();
  }
});

test('POST /api/debtors registra deudor y rechaza montos menores a $0.01 (422)', async () => {
  const { server, baseUrl, debtorRepository } = await startDebtorsTestServer();

  try {
    const created = await postDebtor(baseUrl, {
      name: '  Doña Mary ',
      amount: 150.555,
      notes: 'Pan y leche',
    });
    assert.equal(created.status, 201);
    const { debtor } = await created.json();
    assert.equal(debtor.name, 'Doña Mary');
    assert.equal(debtor.amount, 150.56);
    assert.equal(debtor.notes, 'Pan y leche');
    assert.equal(debtor.paid, false);
    assert.equal(debtorRepository.debtors[0].createdBy, '507f1f77bcf86cd799439012');

    for (const amount of [0, 0.001, -5, 'abc', null]) {
      const res = await postDebtor(baseUrl, { name: 'Don Pepe', amount });
      assert.equal(res.status, 422, `monto ${amount} debe rechazarse`);
      const body = await res.json();
      assert.equal(body.error.code, 'VALIDATION_ERROR');
      assert.ok(body.error.details.some((d) => d.field === 'amount'));
    }

    const noName = await postDebtor(baseUrl, { name: '  ', amount: 10 });
    assert.equal(noName.status, 422);

    const minimum = await postDebtor(baseUrl, { name: 'Don Pepe', amount: 0.01 });
    assert.equal(minimum.status, 201);
  } finally {
    server.close();
  }
});

test('GET /api/debtors lista solo pendientes con total por cobrar y paginación', async () => {
  const { server, baseUrl } = await startDebtorsTestServer();

  try {
    await postDebtor(baseUrl, { name: 'Doña Mary', amount: 150.5 });
    await postDebtor(baseUrl, { name: 'Don Pepe', amount: 320 });
    await postDebtor(baseUrl, { name: 'Juanito', amount: 45.75 });

    const res = await fetch(`${baseUrl}/api/debtors?limit=2`, { headers: authHeaders('cajero') });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.debtors.length, 2);
    assert.equal(body.debtors[0].name, 'Juanito');
    assert.equal(body.totalPending, 516.25);
    assert.deepEqual(body.pagination, { page: 1, limit: 2, total: 3, totalPages: 2 });
  } finally {
    server.close();
  }
});

test('PATCH /api/debtors/:id/pay liquida la deuda una sola vez (409) y valida el id (400/404)', async () => {
  const { server, baseUrl } = await startDebtorsTestServer();

  try {
    const createdRes = await postDebtor(baseUrl, { name: 'Don Pepe', amount: 320 });
    const { debtor } = await createdRes.json();
    await postDebtor(baseUrl, { name: 'Doña Mary', amount: 150.5 });

    const payRes = await fetch(`${baseUrl}/api/debtors/${debtor._id}/pay`, {
      method: 'PATCH',
      headers: authHeaders('cajero'),
    });
    assert.equal(payRes.status, 200);
    const paid = await payRes.json();
    assert.equal(paid.debtor.paid, true);
    assert.ok(paid.debtor.paidAt);

    const list = await (
      await fetch(`${baseUrl}/api/debtors`, { headers: authHeaders('cajero') })
    ).json();
    assert.equal(list.debtors.length, 1);
    assert.equal(list.totalPending, 150.5);

    const again = await fetch(`${baseUrl}/api/debtors/${debtor._id}/pay`, {
      method: 'PATCH',
      headers: authHeaders('cajero'),
    });
    assert.equal(again.status, 409);
    assert.equal((await again.json()).error.code, 'DEBT_ALREADY_PAID');

    const badId = await fetch(`${baseUrl}/api/debtors/no-es-id/pay`, {
      method: 'PATCH',
      headers: authHeaders('cajero'),
    });
    assert.equal(badId.status, 400);

    const missing = await fetch(
      `${baseUrl}/api/debtors/${new mongoose.Types.ObjectId().toString()}/pay`,
      { method: 'PATCH', headers: authHeaders('cajero') }
    );
    assert.equal(missing.status, 404);
  } finally {
    server.close();
  }
});
