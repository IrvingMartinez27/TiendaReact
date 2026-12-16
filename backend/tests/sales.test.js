import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

const TEST_JWT_SECRET = 'secreto_de_pruebas_ventas_pos_tienda_2026_seguro';
const ADMIN_ID = '507f1f77bcf86cd799439031';
const CAJERO_ID = '507f1f77bcf86cd799439032';

const createMemorySalesRepository = () => {
  const objectId = () => new mongoose.Types.ObjectId();

  const products = [
    {
      _id: objectId(),
      barcode: '7500000000001',
      name: 'Refresco de cola',
      salePrice: 12,
      cost: 8,
      stock: 10,
      minStock: 2,
      unit: 'pieza',
      active: true,
    },
    {
      _id: objectId(),
      barcode: '7500000000002',
      name: 'Galletas de avena',
      salePrice: 19.5,
      cost: 13,
      stock: 5,
      minStock: 1,
      unit: 'pieza',
      active: true,
    },
    {
      _id: objectId(),
      barcode: '7500000000003',
      name: 'Producto descontinuado',
      salePrice: 10,
      cost: 6,
      stock: 10,
      minStock: 1,
      unit: 'pieza',
      active: false,
    },
    {
      _id: objectId(),
      barcode: '7500000000004',
      name: 'Última unidad',
      salePrice: 30,
      cost: 20,
      stock: 1,
      minStock: 1,
      unit: 'pieza',
      active: true,
    },
  ];

  const cashiers = {
    [ADMIN_ID]: { _id: ADMIN_ID, name: 'Admin Pruebas', email: 'admin@tienda.mx' },
    [CAJERO_ID]: { _id: CAJERO_ID, name: 'Cajero Pruebas', email: 'cajero@tienda.mx' },
  };

  const sales = [];
  let sequence = 0;

  const decorate = (sale) => ({ ...sale, cashier: cashiers[String(sale.cashier)] ?? null });
  const findProduct = (id) => products.find((product) => String(product._id) === String(id));

  return {
    products,
    sales,
    findProductsByIds: async (ids) =>
      products.filter((product) => ids.includes(String(product._id))),

    decrementStock: async (productId, quantity) => {
      const product = findProduct(productId);
      if (!product || !product.active || product.stock < quantity) {
        return null;
      }
      product.stock -= quantity;
      return { ...product };
    },

    restoreStock: async (productId, quantity) => {
      const product = findProduct(productId);
      if (product) product.stock += quantity;
    },

    createSale: async (payload) => {
      const sale = {
        _id: objectId().toString(),
        ticketNumber: `TKT-PRUEBA-${++sequence}`,
        createdAt: new Date(),
        ...payload,
      };
      sales.push(sale);
      return sale;
    },

    findPaginated: async ({ skip, limit }) =>
      sales
        .slice()
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(skip, skip + limit)
        .map(decorate),

    count: async () => sales.length,

    findById: async (id) => {
      const sale = sales.find((item) => String(item._id) === String(id));
      return sale ? decorate(sale) : null;
    },

    search: async (term) =>
      products.filter(
        (product) =>
          product.active &&
          (product.barcode === term ||
            product.name.toLowerCase().includes(term.toLowerCase()) ||
            product.barcode.includes(term))
      ),
  };
};

const signToken = (user) =>
  jwt.sign(
    { sub: user.id, email: user.email, role: user.role, name: user.name },
    TEST_JWT_SECRET,
    { expiresIn: '1h' }
  );

const startSalesServer = async () => {
  const repository = createMemorySalesRepository();
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    salesOptions: { repository, jwtSecret: TEST_JWT_SECRET },
    productsOptions: { repository, jwtSecret: TEST_JWT_SECRET },
  });

  const serverInfo = await new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });

  return {
    ...serverInfo,
    repository,
    adminToken: signToken({ id: ADMIN_ID, email: 'admin@tienda.mx', role: 'admin', name: 'Admin Pruebas' }),
    cajeroToken: signToken({ id: CAJERO_ID, email: 'cajero@tienda.mx', role: 'cajero', name: 'Cajero Pruebas' }),
  };
};

const postSale = (baseUrl, token, body) =>
  fetch(`${baseUrl}/api/sales`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

test('POS, historial y búsqueda exigen JWT válido y aceptan admin y cajero (RF-3, RF-5)', async () => {
  const { server, baseUrl, cajeroToken } = await startSalesServer();

  try {
    const noAuthSales = await fetch(`${baseUrl}/api/sales`);
    assert.equal(noAuthSales.status, 401);

    const noAuthSearch = await fetch(`${baseUrl}/api/products/search?q=refresco`);
    assert.equal(noAuthSearch.status, 401);

    const listRes = await fetch(`${baseUrl}/api/sales?page=1&limit=10`, {
      headers: { Authorization: `Bearer ${cajeroToken}` },
    });
    const listBody = await listRes.json();

    assert.equal(listRes.status, 200);
    assert.equal(listBody.ok, true);
    assert.deepEqual(listBody.sales, []);
    assert.equal(listBody.pagination.total, 0);
    assert.equal(listBody.pagination.totalPages, 1);
  } finally {
    server.close();
  }
});

test('POST /api/sales cobra en efectivo, calcula cambio y descuenta stock (RF-3, RF-4)', async () => {
  const { server, baseUrl, repository, cajeroToken, adminToken } = await startSalesServer();
  const refresco = repository.products[0];

  try {
    const res = await postSale(baseUrl, cajeroToken, {
      items: [{ productId: String(refresco._id), quantity: 2 }],
      paymentMethod: 'efectivo',
      payment: { received: 50 },
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.ok, true);
    assert.equal(body.data.total, 24);
    assert.equal(body.data.payment.cash, 24);
    assert.equal(body.data.payment.card, 0);
    assert.equal(body.data.payment.received, 50);
    assert.equal(body.data.payment.change, 26);
    assert.equal(body.data.items[0].quantity, 2);
    assert.equal(body.data.items[0].subtotal, 24);
    // El cajero no recibe costos (RF-2 / información confidencial).
    assert.equal(body.data.items[0].unitCost, undefined);

    assert.equal(refresco.stock, 8);

    // Historial paginado con ticket, fecha, cajero, método y total (RF-5).
    const listRes = await fetch(`${baseUrl}/api/sales`, {
      headers: { Authorization: `Bearer ${cajeroToken}` },
    });
    const listBody = await listRes.json();

    assert.equal(listRes.status, 200);
    assert.equal(listBody.sales.length, 1);
    assert.equal(listBody.sales[0].ticketNumber, body.data.ticketNumber);
    assert.equal(listBody.sales[0].cashier.name, 'Cajero Pruebas');
    assert.equal(listBody.sales[0].paymentMethod, 'efectivo');
    assert.equal(listBody.sales[0].total, 24);
    assert.ok(listBody.sales[0].createdAt);

    // Detalle del ticket: el administrador sí puede ver el costo.
    const detailRes = await fetch(`${baseUrl}/api/sales/${body.data.id}`, {
      headers: { Authorization: `Bearer ${cajeroToken}` },
    });
    const detailBody = await detailRes.json();
    assert.equal(detailRes.status, 200);
    assert.equal(detailBody.data.items[0].unitPrice, 12);
    assert.equal(detailBody.data.items[0].unitCost, undefined);

    const adminDetailRes = await fetch(`${baseUrl}/api/sales/${body.data.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const adminDetailBody = await adminDetailRes.json();
    assert.equal(adminDetailRes.status, 200);
    assert.equal(adminDetailBody.data.items[0].unitCost, 8);
  } finally {
    server.close();
  }
});

test('POST /api/sales acepta tarjeta y mixto, y une productos repetidos del carrito (RF-4)', async () => {
  const { server, baseUrl, repository, cajeroToken } = await startSalesServer();
  const refresco = repository.products[0];
  const galletas = repository.products[1];

  try {
    const tarjetaRes = await postSale(baseUrl, cajeroToken, {
      items: [{ productId: String(galletas._id), quantity: 1 }],
      paymentMethod: 'tarjeta',
    });
    const tarjetaBody = await tarjetaRes.json();
    assert.equal(tarjetaRes.status, 201);
    assert.equal(tarjetaBody.data.total, 19.5);
    assert.equal(tarjetaBody.data.payment.card, 19.5);
    assert.equal(tarjetaBody.data.payment.cash, 0);

    const mixtoRes = await postSale(baseUrl, cajeroToken, {
      items: [
        { productId: String(refresco._id), quantity: 1 },
        { productId: String(refresco._id), quantity: 2 },
      ],
      paymentMethod: 'mixto',
      payment: { cash: 10, card: 26 },
    });
    const mixtoBody = await mixtoRes.json();

    assert.equal(mixtoRes.status, 201);
    assert.equal(mixtoBody.data.total, 36);
    assert.equal(mixtoBody.data.items.length, 1);
    assert.equal(mixtoBody.data.items[0].quantity, 3);
    assert.equal(mixtoBody.data.payment.cash, 10);
    assert.equal(mixtoBody.data.payment.card, 26);
    assert.equal(refresco.stock, 7);
  } finally {
    server.close();
  }
});

test('POST /api/sales rechaza carrito vacío, producto inactivo, stock insuficiente, efectivo insuficiente y mixto descuadrado sin descontar stock (RF-4)', async () => {
  const { server, baseUrl, repository, cajeroToken } = await startSalesServer();
  const refresco = repository.products[0];
  const inactivo = repository.products[2];
  const stockInicial = refresco.stock;

  try {
    const emptyRes = await postSale(baseUrl, cajeroToken, {
      items: [],
      paymentMethod: 'efectivo',
      payment: { received: 10 },
    });
    assert.equal(emptyRes.status, 422);

    const badIdRes = await postSale(baseUrl, cajeroToken, {
      items: [{ productId: 'no-es-id', quantity: 1 }],
      paymentMethod: 'tarjeta',
    });
    assert.equal(badIdRes.status, 400);

    const zeroRes = await postSale(baseUrl, cajeroToken, {
      items: [{ productId: String(refresco._id), quantity: 0 }],
      paymentMethod: 'tarjeta',
    });
    assert.equal(zeroRes.status, 422);

    const inactiveRes = await postSale(baseUrl, cajeroToken, {
      items: [{ productId: String(inactivo._id), quantity: 1 }],
      paymentMethod: 'tarjeta',
    });
    const inactiveBody = await inactiveRes.json();
    assert.equal(inactiveRes.status, 422);
    assert.match(inactiveBody.error.message, /inactivo/);

    const insufficientRes = await postSale(baseUrl, cajeroToken, {
      items: [{ productId: String(refresco._id), quantity: 999 }],
      paymentMethod: 'tarjeta',
    });
    assert.equal(insufficientRes.status, 422);

    const cashRes = await postSale(baseUrl, cajeroToken, {
      items: [{ productId: String(refresco._id), quantity: 1 }],
      paymentMethod: 'efectivo',
      payment: { received: 1 },
    });
    assert.equal(cashRes.status, 422);

    const mismatchRes = await postSale(baseUrl, cajeroToken, {
      items: [{ productId: String(refresco._id), quantity: 1 }],
      paymentMethod: 'mixto',
      payment: { cash: 5, card: 5 },
    });
    const mismatchBody = await mismatchRes.json();
    assert.equal(mismatchRes.status, 422);
    assert.equal(mismatchBody.error.code, 'PAYMENT_MISMATCH');

    assert.equal(refresco.stock, stockInicial);
    assert.equal(repository.sales.length, 0);
  } finally {
    server.close();
  }
});

test('Dos cobros simultáneos por la última unidad: uno se registra y el otro recibe 422 sin stock negativo (RF-4)', async () => {
  const { server, baseUrl, repository, cajeroToken } = await startSalesServer();
  const ultima = repository.products[3];

  try {
    const sale = (token) =>
      postSale(baseUrl, token, {
        items: [{ productId: String(ultima._id), quantity: 1 }],
        paymentMethod: 'tarjeta',
      });

    const responses = await Promise.all([sale(cajeroToken), sale(cajeroToken)]);
    const statuses = responses.map((res) => res.status).sort((a, b) => a - b);

    assert.deepEqual(statuses, [201, 422]);
    assert.equal(repository.sales.length, 1);
    assert.equal(ultima.stock, 0);
    assert.ok(ultima.stock >= 0);
  } finally {
    server.close();
  }
});

test('Búsqueda del POS devuelve [] sin texto, prioriza código de barras exacto y oculta costos (RF-3)', async () => {
  const { server, baseUrl, repository, cajeroToken } = await startSalesServer();
  const refresco = repository.products[0];

  try {
    const emptyRes = await fetch(`${baseUrl}/api/products/search?q=`, {
      headers: { Authorization: `Bearer ${cajeroToken}` },
    });
    const emptyBody = await emptyRes.json();
    assert.equal(emptyRes.status, 200);
    assert.deepEqual(emptyBody.products, []);

    const exactRes = await fetch(
      `${baseUrl}/api/products/search?q=${encodeURIComponent(refresco.barcode)}`,
      { headers: { Authorization: `Bearer ${cajeroToken}` } }
    );
    const exactBody = await exactRes.json();
    assert.equal(exactRes.status, 200);
    assert.equal(exactBody.products[0].id, String(refresco._id));
    assert.equal(exactBody.products[0].salePrice, 12);
    assert.equal(exactBody.products[0].cost, undefined);
    assert.equal(exactBody.products[0].unit, 'pieza');

    const nameRes = await fetch(
      `${baseUrl}/api/products/search?q=${encodeURIComponent('galletas')}`,
      { headers: { Authorization: `Bearer ${cajeroToken}` } }
    );
    const nameBody = await nameRes.json();
    assert.equal(nameBody.products.length, 1);
    assert.equal(nameBody.products[0].name, 'Galletas de avena');

    const inactiveRes = await fetch(
      `${baseUrl}/api/products/search?q=${encodeURIComponent('descontinuado')}`,
      { headers: { Authorization: `Bearer ${cajeroToken}` } }
    );
    const inactiveBody = await inactiveRes.json();
    assert.deepEqual(inactiveBody.products, []);
  } finally {
    server.close();
  }
});
