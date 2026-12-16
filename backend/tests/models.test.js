import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import {
  Category,
  Debtor,
  Product,
  Provider,
  Sale,
  ShiftClosure,
  User,
} from '../src/models/index.js';
import { calculateSalePrice, PRODUCT_UNITS, PROFIT_TYPES } from '../src/models/Product.js';
import { WEEK_DAYS } from '../src/models/Provider.js';
import { PAYMENT_METHODS } from '../src/models/Sale.js';

const hasIndex = (schema, fieldName, checkOptions = () => true) =>
  schema.indexes().some(([spec, options]) => spec[fieldName] !== undefined && checkOptions(options || {}));

test('models/index.js exporta y registra los 7 modelos oficiales en Mongoose', () => {
  const models = [User, Category, Provider, Product, Sale, Debtor, ShiftClosure];
  assert.equal(models.length, 7);

  for (const model of models) {
    assert.equal(typeof model.modelName, 'string');
    assert.equal(mongoose.models[model.modelName], model);
  }
});

test('Category: valida nombre obligatorio y define índice único insensible a mayúsculas', async () => {
  const valid = new Category({ name: '  Bebidas  ' });
  await valid.validate();
  assert.equal(valid.name, 'Bebidas');

  const invalid = new Category({ name: '' });
  await assert.rejects(() => invalid.validate(), (err) => {
    assert.equal(err.name, 'ValidationError');
    assert.ok(err.errors.name);
    return true;
  });

  assert.equal(
    hasIndex(
      Category.schema,
      'name',
      (opts) => opts.unique === true && opts.collation?.locale === 'es'
    ),
    true
  );
});

test('Provider: normaliza días de preventa/reparto (lunes-domingo) y valida correo opcional', async () => {
  const provider = new Provider({
    name: 'Distribuidora del Sur',
    phone: '5512345678',
    email: '',
    presaleDays: ['Lunes', 'Miércoles', 'lunes'],
    deliveryDays: ['Sábado', 'Domingo'],
  });

  await provider.validate();
  assert.deepEqual(provider.presaleDays, ['lunes', 'miercoles']);
  assert.deepEqual(provider.deliveryDays, ['sabado', 'domingo']);
  assert.equal(WEEK_DAYS.length, 7);

  const badEmail = new Provider({
    name: 'Proveedor Inválido',
    email: 'correo-malo',
  });
  await assert.rejects(() => badEmail.validate(), (err) => {
    assert.equal(err.name, 'ValidationError');
    assert.ok(err.errors.email);
    return true;
  });

  const badDay = new Provider({
    name: 'Proveedor Día Malo',
    presaleDays: ['funday'],
  });
  await assert.rejects(() => badDay.validate(), (err) => {
    assert.equal(err.name, 'ValidationError');
    return true;
  });
});

test('Product: calcula salePrice a 2 decimales (porcentaje y monto_fijo), barcode opcional único y refs', async () => {
  assert.equal(calculateSalePrice(13.33, 'porcentaje', 15), 15.33);
  assert.equal(calculateSalePrice(12.5, 'monto_fijo', 4.25), 16.75);
  assert.deepEqual(PROFIT_TYPES, ['porcentaje', 'monto_fijo']);
  assert.deepEqual(PRODUCT_UNITS, ['pieza', 'kilo', 'litro', 'caja']);

  const categoryId = new mongoose.Types.ObjectId();
  const providerId = new mongoose.Types.ObjectId();

  const byPercent = new Product({
    barcode: '   ',
    name: 'Coca-Cola 600ml',
    category: categoryId,
    provider: providerId,
    cost: 13.33,
    profitType: 'porcentaje',
    profitValue: 15,
    stock: 24,
    minStock: 6,
    unit: 'pieza',
  });

  await byPercent.validate();
  assert.equal(byPercent.barcode, undefined);
  assert.equal(byPercent.salePrice, 15.33);
  assert.equal(byPercent.active, true);

  const byFixed = new Product({
    barcode: '7501055300075',
    name: 'Arroz Granel',
    category: categoryId,
    provider: providerId,
    cost: 22.1,
    profitType: 'monto_fijo',
    profitValue: 5.4,
    stock: 10.5,
    minStock: 2,
    unit: 'kilo',
  });

  await byFixed.validate();
  assert.equal(byFixed.salePrice, 27.5);
  assert.equal(byFixed.stock, 10.5);

  const invalidProduct = new Product({
    name: 'Producto Malo',
    category: categoryId,
    provider: providerId,
    cost: -5,
    profitType: 'porcentaje',
    profitValue: 10,
    stock: -1,
    unit: 'tonelada',
  });

  await assert.rejects(() => invalidProduct.validate(), (err) => {
    assert.equal(err.name, 'ValidationError');
    assert.ok(err.errors.cost);
    assert.ok(err.errors.stock);
    assert.ok(err.errors.unit);
    return true;
  });

  assert.equal(
    hasIndex(
      Product.schema,
      'barcode',
      (opts) => opts.unique === true && Boolean(opts.partialFilterExpression?.barcode)
    ),
    true
  );
  assert.equal(hasIndex(Product.schema, 'category'), true);
  assert.equal(hasIndex(Product.schema, 'provider'), true);
  assert.equal(Product.schema.path('category').options.ref, 'Category');
  assert.equal(Product.schema.path('provider').options.ref, 'Provider');
});

test('Sale: cumple contrato de Dashboard/POS, autogenera ticketNumber y rechaza carrito vacío', async () => {
  assert.deepEqual(PAYMENT_METHODS, ['efectivo', 'tarjeta', 'mixto']);

  const cashierId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();

  const sale = new Sale({
    cashier: cashierId,
    items: [
      {
        product: productId,
        barcode: '7501055300075',
        name: 'Coca-Cola 600ml',
        quantity: 2,
        unitCost: 13.33,
        unitPrice: 18,
        subtotal: 36,
      },
    ],
    paymentMethod: 'mixto',
    payment: {
      cash: 20,
      card: 16,
      received: 20,
      change: 0,
    },
    total: 36,
  });

  await sale.validate();
  assert.match(sale.ticketNumber, /^TKT-/);
  assert.equal(sale.payment.cash, 20);
  assert.equal(sale.payment.card, 16);

  const emptySale = new Sale({
    cashier: cashierId,
    items: [],
    paymentMethod: 'efectivo',
    payment: { cash: 0, card: 0 },
    total: 0,
  });

  await assert.rejects(() => emptySale.validate(), (err) => {
    assert.equal(err.name, 'ValidationError');
    assert.ok(err.errors.items);
    assert.ok(err.errors.total);
    return true;
  });

  assert.equal(
    hasIndex(Sale.schema, 'ticketNumber', (opts) => opts.unique === true),
    true
  );
  assert.equal(hasIndex(Sale.schema, 'createdAt'), true);
});

test('Debtor: valida monto mínimo de $0.01 y defaults para fiado', async () => {
  const valid = new Debtor({
    name: 'Juan Pérez',
    amount: 45.5,
    notes: 'Refresco y pan',
  });

  await valid.validate();
  assert.equal(valid.paid, false);
  assert.equal(valid.paidAt, null);

  const zeroAmount = new Debtor({
    name: 'Juan Pérez',
    amount: 0,
  });

  await assert.rejects(() => zeroAmount.validate(), (err) => {
    assert.equal(err.name, 'ValidationError');
    assert.ok(err.errors.amount);
    assert.match(err.errors.amount.message, /\$0\.01/);
    return true;
  });
});

test('ShiftClosure: valida periodo, top 3 productos, efectivo siguiente turno y fallback IA', async () => {
  const adminId = new mongoose.Types.ObjectId();
  const start = new Date('2026-12-08T00:00:00.000Z');
  const end = new Date('2026-12-08T18:00:00.000Z');

  const closure = new ShiftClosure({
    closedBy: adminId,
    periodStart: start,
    periodEnd: end,
    salesCount: 15,
    productsSold: 42,
    cashTotal: 850.5,
    cardTotal: 420,
    totalRevenue: 1270.5,
    totalCost: 890,
    grossProfit: 380.5,
    netProfit: 380.5,
    topProducts: [
      { product: new mongoose.Types.ObjectId(), name: 'Coca-Cola 600ml', quantity: 10, revenue: 180 },
      { product: new mongoose.Types.ObjectId(), name: 'Leche 1L', quantity: 6, revenue: 168 },
      { product: new mongoose.Types.ObjectId(), name: 'Pan Blanco', quantity: 4, revenue: 160 },
    ],
    nextShiftCash: 500,
    aiPrediction: {
      available: false,
      summary: '',
      estimatedSales: null,
      reason: 'Historial menor a 2 días',
    },
  });

  await closure.validate();
  assert.equal(closure.aiPrediction.available, false);

  const invalidPeriod = new ShiftClosure({
    closedBy: adminId,
    periodStart: end,
    periodEnd: start,
    nextShiftCash: -10,
    topProducts: [
      { name: 'A', quantity: 1 },
      { name: 'B', quantity: 1 },
      { name: 'C', quantity: 1 },
      { name: 'D', quantity: 1 },
    ],
  });

  await assert.rejects(() => invalidPeriod.validate(), (err) => {
    assert.equal(err.name, 'ValidationError');
    assert.ok(err.errors.periodEnd);
    assert.ok(err.errors.nextShiftCash);
    assert.ok(err.errors.topProducts);
    return true;
  });

  assert.equal(hasIndex(ShiftClosure.schema, 'periodEnd'), true);
});

test('Integración con errorHandler: ValidationError real de Debtor responde HTTP 422 en es-MX', async () => {
  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    registerExtraRoutes: (expressApp) => {
      expressApp.get('/api/_test/debtor-invalid', async (_req, _res, next) => {
        try {
          const invalidDebtor = new Debtor({ name: 'A', amount: 0 });
          await invalidDebtor.validate();
        } catch (error) {
          next(error);
        }
      });
    },
  });

  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });

  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/_test/debtor-invalid`);
    const body = await res.json();

    assert.equal(res.status, 422);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
    assert.equal(body.error.details.some((item) => item.field === 'amount'), true);
  } finally {
    server.close();
  }
});
