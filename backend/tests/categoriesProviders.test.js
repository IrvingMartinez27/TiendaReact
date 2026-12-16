import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

const TEST_JWT_SECRET = 'secreto_de_pruebas_jwt_catalogos_2026_super_seguro';

const makeToken = (role = 'admin') =>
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

const normalizeKey = (value) =>
  String(value)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const createInMemoryCatalogStore = () => {
  const categories = [];
  const providers = [];
  const linkedCategoryCounts = new Map();
  const linkedProviderCounts = new Map();

  const categoryRepository = {
    async findAll({ search = '', page = 1, limit = 50 } = {}) {
      const needle = normalizeKey(search);
      const filtered = categories
        .filter((item) => !needle || normalizeKey(item.name).includes(needle))
        .sort((a, b) => a.name.localeCompare(b.name, 'es'));
      const start = (page - 1) * limit;
      return {
        items: filtered.slice(start, start + limit),
        total: filtered.length,
      };
    },
    async findById(id) {
      return categories.find((item) => item._id === id) || null;
    },
    async findByName(name, excludeId = null) {
      const target = normalizeKey(name);
      return (
        categories.find(
          (item) => normalizeKey(item.name) === target && (!excludeId || item._id !== excludeId)
        ) || null
      );
    },
    async create(data) {
      const now = new Date().toISOString();
      const doc = {
        _id: new mongoose.Types.ObjectId().toString(),
        name: data.name,
        createdAt: now,
        updatedAt: now,
      };
      categories.push(doc);
      return doc;
    },
    async updateById(id, data) {
      const item = categories.find((c) => c._id === id);
      if (!item) return null;
      item.name = data.name;
      item.updatedAt = new Date().toISOString();
      return item;
    },
    async countAssociatedProducts(categoryId) {
      return linkedCategoryCounts.get(categoryId) || 0;
    },
    async deleteById(id) {
      const index = categories.findIndex((c) => c._id === id);
      if (index === -1) return null;
      const [removed] = categories.splice(index, 1);
      return removed;
    },
  };

  const providerRepository = {
    async findAll({ search = '', page = 1, limit = 50 } = {}) {
      const needle = normalizeKey(search);
      const filtered = providers
        .filter(
          (item) =>
            !needle ||
            normalizeKey(item.name).includes(needle) ||
            normalizeKey(item.phone).includes(needle) ||
            normalizeKey(item.email).includes(needle)
        )
        .sort((a, b) => a.name.localeCompare(b.name, 'es'));
      const start = (page - 1) * limit;
      return {
        items: filtered.slice(start, start + limit),
        total: filtered.length,
      };
    },
    async findById(id) {
      return providers.find((item) => item._id === id) || null;
    },
    async create(data) {
      const now = new Date().toISOString();
      const doc = {
        _id: new mongoose.Types.ObjectId().toString(),
        name: data.name,
        phone: data.phone || '',
        email: data.email || '',
        presaleDays: [...(data.presaleDays || [])],
        deliveryDays: [...(data.deliveryDays || [])],
        createdAt: now,
        updatedAt: now,
      };
      providers.push(doc);
      return doc;
    },
    async updateById(id, data) {
      const item = providers.find((p) => p._id === id);
      if (!item) return null;
      item.name = data.name;
      item.phone = data.phone || '';
      item.email = data.email || '';
      item.presaleDays = [...(data.presaleDays || [])];
      item.deliveryDays = [...(data.deliveryDays || [])];
      item.updatedAt = new Date().toISOString();
      return item;
    },
    async countAssociatedProducts(providerId) {
      return linkedProviderCounts.get(providerId) || 0;
    },
    async deleteById(id) {
      const index = providers.findIndex((p) => p._id === id);
      if (index === -1) return null;
      const [removed] = providers.splice(index, 1);
      return removed;
    },
  };

  return {
    categoryRepository,
    providerRepository,
    setCategoryProductCount: (id, count) => linkedCategoryCounts.set(id, count),
    setProviderProductCount: (id, count) => linkedProviderCounts.set(id, count),
  };
};

const startCatalogTestServer = async () => {
  const store = createInMemoryCatalogStore();
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    authOptions: { jwtSecret: TEST_JWT_SECRET },
    categoryOptions: { categoryRepository: store.categoryRepository },
    providerOptions: { providerRepository: store.providerRepository },
  });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}`, store });
    });
  });
};

test('Endpoints /api/categories y /api/providers exigen JWT (401) y rol admin (403)', async () => {
  const { server, baseUrl } = await startCatalogTestServer();
  const cajeroToken = makeToken('cajero');

  try {
    const [catUnauth, provUnauth] = await Promise.all([
      fetch(`${baseUrl}/api/categories`),
      fetch(`${baseUrl}/api/providers`),
    ]);
    assert.equal(catUnauth.status, 401);
    assert.equal(provUnauth.status, 401);

    const [catForbidden, provForbidden] = await Promise.all([
      fetch(`${baseUrl}/api/categories`, {
        headers: { Authorization: `Bearer ${cajeroToken}` },
      }),
      fetch(`${baseUrl}/api/providers`, {
        headers: { Authorization: `Bearer ${cajeroToken}` },
      }),
    ]);
    assert.equal(catForbidden.status, 403);
    assert.equal(provForbidden.status, 403);
  } finally {
    server.close();
  }
});

test('CRUD /api/categories valida duplicados (409), validaciones (422), IDs (400) y bloqueo con productos (409) (RF-8)', async () => {
  const { server, baseUrl, store } = await startCatalogTestServer();
  const adminHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${makeToken('admin')}`,
  };

  try {
    // 1. Validación 422 si nombre vacío
    const emptyRes = await fetch(`${baseUrl}/api/categories`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ name: ' ' }),
    });
    const emptyBody = await emptyRes.json();
    assert.equal(emptyRes.status, 422);
    assert.equal(emptyBody.error.code, 'VALIDATION_ERROR');

    // 2. Crear categoría
    const createRes = await fetch(`${baseUrl}/api/categories`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ name: 'Bebidas' }),
    });
    const createBody = await createRes.json();
    assert.equal(createRes.status, 201);
    assert.equal(createBody.ok, true);
    assert.equal(createBody.category.name, 'Bebidas');
    const categoryId = createBody.category.id;

    // 3. Rechazar duplicado insensible a mayúsculas con HTTP 409
    const dupRes = await fetch(`${baseUrl}/api/categories`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ name: 'bebidas' }),
    });
    const dupBody = await dupRes.json();
    assert.equal(dupRes.status, 409);
    assert.equal(dupBody.error.code, 'DUPLICATE_KEY');

    // 4. Listar categorías con paginación y búsqueda
    const listRes = await fetch(`${baseUrl}/api/categories?search=beb`, {
      headers: adminHeaders,
    });
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listBody.categories.length, 1);
    assert.equal(listBody.pagination.total, 1);

    // 5. Editar categoría
    const updateRes = await fetch(`${baseUrl}/api/categories/${categoryId}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ name: 'Bebidas y Refrescos' }),
    });
    const updateBody = await updateRes.json();
    assert.equal(updateRes.status, 200);
    assert.equal(updateBody.category.name, 'Bebidas y Refrescos');

    // 6. ID inválido responde HTTP 400
    const badIdRes = await fetch(`${baseUrl}/api/categories/id-invalido`, {
      headers: adminHeaders,
    });
    assert.equal(badIdRes.status, 400);

    // 7. Bloqueo HTTP 409 al intentar eliminar con productos asociados
    store.setCategoryProductCount(categoryId, 3);
    const blockedDeleteRes = await fetch(`${baseUrl}/api/categories/${categoryId}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    const blockedDeleteBody = await blockedDeleteRes.json();
    assert.equal(blockedDeleteRes.status, 409);
    assert.equal(blockedDeleteBody.error.code, 'CATEGORY_HAS_PRODUCTS');

    // 8. Eliminar sin productos asociados responde HTTP 200
    store.setCategoryProductCount(categoryId, 0);
    const deleteRes = await fetch(`${baseUrl}/api/categories/${categoryId}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert.equal(deleteRes.status, 200);

    // 9. Consultar categoría ya eliminada responde HTTP 404
    const notFoundRes = await fetch(`${baseUrl}/api/categories/${categoryId}`, {
      headers: adminHeaders,
    });
    assert.equal(notFoundRes.status, 404);
  } finally {
    server.close();
  }
});

test('CRUD /api/providers normaliza dias lunes-domingo, valida campos (422) y bloquea eliminacion con productos (409) (RF-9)', async () => {
  const { server, baseUrl, store } = await startCatalogTestServer();
  const adminHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${makeToken('admin')}`,
  };

  try {
    // 1. Validación 422 ante correo o día inválido
    const invalidRes = await fetch(`${baseUrl}/api/providers`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'FEMSA',
        email: 'correo-invalido',
        presaleDays: ['lunes', 'feriado'],
      }),
    });
    const invalidBody = await invalidRes.json();
    assert.equal(invalidRes.status, 422);
    assert.equal(invalidBody.error.code, 'VALIDATION_ERROR');
    assert.ok(invalidBody.error.details.length >= 2);

    // 2. Crear proveedor con normalización de días y orden lunes-domingo
    const createRes = await fetch(`${baseUrl}/api/providers`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Coca-Cola FEMSA',
        phone: '55-1234-5678',
        email: 'VENTAS@FEMSA.MX',
        presaleDays: ['Miércoles', 'Lunes', 'lunes'],
        deliveryDays: ['Sábado', 'Jueves'],
      }),
    });
    const createBody = await createRes.json();
    assert.equal(createRes.status, 201);
    assert.equal(createBody.provider.name, 'Coca-Cola FEMSA');
    assert.equal(createBody.provider.email, 'ventas@femsa.mx');
    assert.deepEqual(createBody.provider.presaleDays, ['lunes', 'miercoles']);
    assert.deepEqual(createBody.provider.deliveryDays, ['jueves', 'sabado']);
    const providerId = createBody.provider.id;

    // 3. Crear proveedor solo con nombre (teléfono, correo y días opcionales)
    const minimalRes = await fetch(`${baseUrl}/api/providers`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ name: 'Bimbo Local' }),
    });
    const minimalBody = await minimalRes.json();
    assert.equal(minimalRes.status, 201);
    assert.equal(minimalBody.provider.phone, '');
    assert.equal(minimalBody.provider.email, '');
    assert.deepEqual(minimalBody.provider.presaleDays, []);
    assert.deepEqual(minimalBody.provider.deliveryDays, []);

    // 4. Listar y filtrar proveedores
    const listRes = await fetch(`${baseUrl}/api/providers?search=femsa`, {
      headers: adminHeaders,
    });
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listBody.providers.length, 1);

    // 5. Editar proveedor
    const updateRes = await fetch(`${baseUrl}/api/providers/${providerId}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Coca-Cola FEMSA Norte',
        phone: '55-9999-0000',
        email: '',
        presaleDays: ['martes'],
        deliveryDays: ['viernes'],
      }),
    });
    const updateBody = await updateRes.json();
    assert.equal(updateRes.status, 200);
    assert.equal(updateBody.provider.name, 'Coca-Cola FEMSA Norte');
    assert.deepEqual(updateBody.provider.presaleDays, ['martes']);
    assert.deepEqual(updateBody.provider.deliveryDays, ['viernes']);

    // 6. Bloqueo HTTP 409 si tiene productos asociados
    store.setProviderProductCount(providerId, 5);
    const blockedRes = await fetch(`${baseUrl}/api/providers/${providerId}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    const blockedBody = await blockedRes.json();
    assert.equal(blockedRes.status, 409);
    assert.equal(blockedBody.error.code, 'PROVIDER_HAS_PRODUCTS');

    // 7. Eliminar proveedor sin productos asociados responde HTTP 200
    store.setProviderProductCount(providerId, 0);
    const deleteRes = await fetch(`${baseUrl}/api/providers/${providerId}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert.equal(deleteRes.status, 200);
  } finally {
    server.close();
  }
});
