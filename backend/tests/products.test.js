import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

const TEST_JWT_SECRET = 'secreto_de_pruebas_jwt_inventario_2026_super_seguro';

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

const createInMemoryProductRepository = () => {
  const categories = new Map([
    ['507f1f77bcf86cd799439101', { _id: '507f1f77bcf86cd799439101', name: 'Bebidas' }],
    ['507f1f77bcf86cd799439102', { _id: '507f1f77bcf86cd799439102', name: 'Botanas' }],
  ]);
  const providers = new Map([
    ['507f1f77bcf86cd799439201', { _id: '507f1f77bcf86cd799439201', name: 'Coca-Cola FEMSA' }],
    ['507f1f77bcf86cd799439202', { _id: '507f1f77bcf86cd799439202', name: 'Sabritas' }],
  ]);
  const products = [];

  const hydrate = (doc) => {
    if (!doc) return null;
    return {
      ...doc,
      category: categories.get(String(doc.category)) || doc.category,
      provider: providers.get(String(doc.provider)) || doc.provider,
    };
  };

  return {
    categoryIds: {
      bebidas: '507f1f77bcf86cd799439101',
      botanas: '507f1f77bcf86cd799439102',
    },
    providerIds: {
      femsa: '507f1f77bcf86cd799439201',
      sabritas: '507f1f77bcf86cd799439202',
    },
    async findAll({ search = '', category = '', provider = '', active } = {}) {
      const needle = search.toLowerCase();
      return products
        .filter((item) => {
          if (category && String(item.category) !== category) return false;
          if (provider && String(item.provider) !== provider) return false;
          if (typeof active === 'boolean' && item.active !== active) return false;
          if (needle) {
            const matchesName = item.name.toLowerCase().includes(needle);
            const matchesBarcode = String(item.barcode || '').toLowerCase().includes(needle);
            return matchesName || matchesBarcode;
          }
          return true;
        })
        .map(hydrate);
    },
    async search(term) {
      const needle = term.toLowerCase();
      return products
        .filter((item) => {
          if (!item.active) return false;
          return (
            item.name.toLowerCase().includes(needle) ||
            String(item.barcode || '').toLowerCase().includes(needle)
          );
        })
        .map(hydrate);
    },
    async findById(id) {
      const found = products.find((item) => item._id === id);
      return hydrate(found);
    },
    async findByBarcode(barcode, excludeId = null) {
      if (!barcode) return null;
      return (
        products.find(
          (item) => item.barcode === barcode && (!excludeId || item._id !== excludeId)
        ) || null
      );
    },
    async categoryExists(id) {
      return categories.has(id);
    },
    async providerExists(id) {
      return providers.has(id);
    },
    async create(data) {
      const now = new Date().toISOString();
      const doc = {
        _id: new mongoose.Types.ObjectId().toString(),
        ...data,
        createdAt: now,
        updatedAt: now,
      };
      products.push(doc);
      return hydrate(doc);
    },
    async updateById(id, data) {
      const item = products.find((p) => p._id === id);
      if (!item) return null;
      Object.assign(item, data, { updatedAt: new Date().toISOString() });
      if (Object.prototype.hasOwnProperty.call(data, 'barcode') && data.barcode === undefined) {
        delete item.barcode;
      }
      return hydrate(item);
    },
    async deleteById(id) {
      const index = products.findIndex((p) => p._id === id);
      if (index === -1) return null;
      const [removed] = products.splice(index, 1);
      return hydrate(removed);
    },
  };
};

const startProductsTestServer = async () => {
  const productRepository = createInMemoryProductRepository();
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    authOptions: { jwtSecret: TEST_JWT_SECRET },
    productOptions: { productRepository },
  });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}`, productRepository });
    });
  });
};

test('Endpoints /api/products protegen CRUD solo para admin (401/403) y permiten /search al cajero sin costos', async () => {
  const { server, baseUrl, productRepository } = await startProductsTestServer();
  const adminHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${makeToken('admin')}`,
  };
  const cajeroHeaders = {
    Authorization: `Bearer ${makeToken('cajero')}`,
  };

  try {
    // 1. Sin token -> 401
    const unauthRes = await fetch(`${baseUrl}/api/products`);
    assert.equal(unauthRes.status, 401);

    // 2. Cajero bloqueado en CRUD -> 403
    const cajeroListRes = await fetch(`${baseUrl}/api/products`, { headers: cajeroHeaders });
    assert.equal(cajeroListRes.status, 403);

    // 3. Admin crea un producto
    const createRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        barcode: '7501055300075',
        name: 'Coca-Cola 600ml',
        category: productRepository.categoryIds.bebidas,
        provider: productRepository.providerIds.femsa,
        cost: 12.5,
        profitType: 'porcentaje',
        profitValue: 30,
        stock: 20,
        minStock: 5,
        unit: 'pieza',
      }),
    });
    assert.equal(createRes.status, 201);

    // 4. Cajero puede consultar /api/products/search sin recibir costos ni ganancias
    const cajeroSearchRes = await fetch(`${baseUrl}/api/products/search?q=7501055300075`, {
      headers: cajeroHeaders,
    });
    const cajeroSearchBody = await cajeroSearchRes.json();
    assert.equal(cajeroSearchRes.status, 200);
    assert.equal(cajeroSearchBody.products.length, 1);
    assert.equal(cajeroSearchBody.products[0].salePrice, 16.25);
    assert.equal(cajeroSearchBody.products[0].cost, undefined);
    assert.equal(cajeroSearchBody.products[0].profitValue, undefined);

    // 5. Consulta vacía en /search devuelve [] sin error (RF-3)
    const emptySearchRes = await fetch(`${baseUrl}/api/products/search?q=`, {
      headers: cajeroHeaders,
    });
    const emptySearchBody = await emptySearchRes.json();
    assert.equal(emptySearchRes.status, 200);
    assert.deepEqual(emptySearchBody.products, []);
  } finally {
    server.close();
  }
});

test('CRUD /api/products calcula salePrice a 2 decimales (porcentaje y monto_fijo), permite barcode opcional y rechaza duplicados (409) (RF-7)', async () => {
  const { server, baseUrl, productRepository } = await startProductsTestServer();
  const adminHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${makeToken('admin')}`,
  };

  try {
    // 1. Porcentaje con redondeo exacto a 2 decimales: 13.33 * 1.15 = 15.3295 -> 15.33
    const pctRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        barcode: '75010001',
        name: 'Refresco Naranja 600ml',
        category: productRepository.categoryIds.bebidas,
        provider: productRepository.providerIds.femsa,
        cost: 13.33,
        profitType: 'porcentaje',
        profitValue: 15,
        stock: 10,
        minStock: 3,
        unit: 'pieza',
      }),
    });
    const pctBody = await pctRes.json();
    assert.equal(pctRes.status, 201);
    assert.equal(pctBody.product.salePrice, 15.33);
    assert.equal(pctBody.product.category.name, 'Bebidas');
    assert.equal(pctBody.product.provider.name, 'Coca-Cola FEMSA');
    const productId = pctBody.product.id;

    // 2. Monto fijo sin código de barras (opcional): 18.50 + 4.25 = 22.75
    const fixedRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        barcode: '',
        name: 'Papas a granel',
        category: productRepository.categoryIds.botanas,
        provider: productRepository.providerIds.sabritas,
        cost: 18.5,
        profitType: 'monto_fijo',
        profitValue: 4.25,
        stock: 2.5,
        minStock: 1,
        unit: 'kilo',
      }),
    });
    const fixedBody = await fixedRes.json();
    assert.equal(fixedRes.status, 201);
    assert.equal(fixedBody.product.barcode, '');
    assert.equal(fixedBody.product.salePrice, 22.75);
    assert.equal(fixedBody.product.unit, 'kilo');

    // 3. Segundo producto sin código de barras es válido (índice único parcial)
    const noBarcode2 = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Agua Purificada',
        category: productRepository.categoryIds.bebidas,
        provider: productRepository.providerIds.femsa,
        cost: 10,
        profitType: 'monto_fijo',
        profitValue: 5,
        stock: 15,
        minStock: 4,
        unit: 'litro',
      }),
    });
    assert.equal(noBarcode2.status, 201);

    // 4. Código de barras duplicado responde HTTP 409
    const dupRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        barcode: '75010001',
        name: 'Otro Refresco',
        category: productRepository.categoryIds.bebidas,
        provider: productRepository.providerIds.femsa,
        cost: 10,
        profitType: 'porcentaje',
        profitValue: 20,
        unit: 'caja',
      }),
    });
    const dupBody = await dupRes.json();
    assert.equal(dupRes.status, 409);
    assert.equal(dupBody.error.code, 'DUPLICATE_KEY');

    // 5. Editar producto recalcula salePrice automáticamente
    const updateRes = await fetch(`${baseUrl}/api/products/${productId}`, {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({
        barcode: '75010001',
        name: 'Refresco Naranja 600ml Pet',
        category: productRepository.categoryIds.bebidas,
        provider: productRepository.providerIds.femsa,
        cost: 14,
        profitType: 'monto_fijo',
        profitValue: 6.5,
        stock: 12,
        minStock: 4,
        unit: 'pieza',
      }),
    });
    const updateBody = await updateRes.json();
    assert.equal(updateRes.status, 200);
    assert.equal(updateBody.product.salePrice, 20.5);

    // 6. Cambiar estado con PATCH /status
    const statusRes = await fetch(`${baseUrl}/api/products/${productId}/status`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ active: false }),
    });
    const statusBody = await statusRes.json();
    assert.equal(statusRes.status, 200);
    assert.equal(statusBody.product.active, false);

    // 7. Eliminar producto
    const deleteRes = await fetch(`${baseUrl}/api/products/${productId}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert.equal(deleteRes.status, 200);

    // 8. Consultar eliminado -> 404 y formato inválido -> 400
    const [notFoundRes, badIdRes] = await Promise.all([
      fetch(`${baseUrl}/api/products/${productId}`, { headers: adminHeaders }),
      fetch(`${baseUrl}/api/products/no-es-object-id`, { headers: adminHeaders }),
    ]);
    assert.equal(notFoundRes.status, 404);
    assert.equal(badIdRes.status, 400);
  } finally {
    server.close();
  }
});

test('Búsqueda de /api/products prioriza coincidencia exacta de código de barras y valida referencias (422) (RF-7)', async () => {
  const { server, baseUrl, productRepository } = await startProductsTestServer();
  const adminHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${makeToken('admin')}`,
  };

  try {
    // 1. Referencias inexistentes o unidad inválida -> HTTP 422
    const invalidRefRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Producto Inválido',
        category: '507f1f77bcf86cd799439999',
        provider: '507f1f77bcf86cd799439888',
        cost: 10,
        profitType: 'porcentaje',
        profitValue: 20,
        unit: 'pieza',
      }),
    });
    const invalidRefBody = await invalidRefRes.json();
    assert.equal(invalidRefRes.status, 422);
    assert.equal(invalidRefBody.error.code, 'INVALID_REFERENCE');

    const invalidUnitRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Producto Unidad Mala',
        category: productRepository.categoryIds.bebidas,
        provider: productRepository.providerIds.femsa,
        cost: -5,
        profitType: 'porcentaje',
        profitValue: 10,
        unit: 'tonelada',
      }),
    });
    assert.equal(invalidUnitRes.status, 422);

    // 2. Crear productos con códigos parecidos para verificar prioridad exacta de barcode
    await Promise.all([
      fetch(`${baseUrl}/api/products`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          barcode: '123456789',
          name: 'Aguas 12345',
          category: productRepository.categoryIds.bebidas,
          provider: productRepository.providerIds.femsa,
          cost: 10,
          profitType: 'monto_fijo',
          profitValue: 5,
          unit: 'pieza',
        }),
      }),
      fetch(`${baseUrl}/api/products`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          barcode: '12345',
          name: 'Zumo Exacto',
          category: productRepository.categoryIds.bebidas,
          provider: productRepository.providerIds.femsa,
          cost: 12,
          profitType: 'monto_fijo',
          profitValue: 3,
          unit: 'pieza',
        }),
      }),
    ]);

    const searchRes = await fetch(`${baseUrl}/api/products?search=12345`, {
      headers: adminHeaders,
    });
    const searchBody = await searchRes.json();
    assert.equal(searchRes.status, 200);
    assert.equal(searchBody.products.length, 2);
    // Aunque "Zumo Exacto" va alfabéticamente después que "Aguas 12345",
    // debe salir PRIMERO por coincidencia exacta de barcode!
    assert.equal(searchBody.products[0].barcode, '12345');
    assert.equal(searchBody.products[0].name, 'Zumo Exacto');
  } finally {
    server.close();
  }
});
