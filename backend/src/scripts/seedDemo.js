/**
 * Carga datos de demostración "limpios" para mostrar el POS, Inventario, Dashboard y Corte.
 *
 *   npm run seed:demo                  -> categorías, proveedores, productos y 14 días de ventas
 *   npm run seed:demo -- --sin-ventas  -> solo catálogo
 *
 * Es re-ejecutable: categorías/proveedores se buscan por nombre y productos por código de barras
 * (se actualizan, no se duplican). Las ventas de demo usan folios `TKT-DEMO-*` y se regeneran
 * en cada corrida. No toca usuarios, cortes ni deudores, ni ventas del día de hoy.
 */
import { connectDB, disconnectDB } from '../config/db.js';
import Category from '../models/Category.js';
import Provider from '../models/Provider.js';
import Product from '../models/Product.js';
import Sale from '../models/Sale.js';
import User from '../models/User.js';

const DEMO_TICKET_PREFIX = 'TKT-DEMO-';
const HISTORY_DAYS = 14;
const withSales = !process.argv.includes('--sin-ventas');

const CATEGORIES = [
  'Bebidas',
  'Botanas',
  'Lácteos',
  'Panadería',
  'Abarrotes',
  'Limpieza',
  'Higiene personal',
  'Dulcería',
];

const PROVIDERS = [
  { name: 'Distribuidora Refresquera del Centro', phone: '555-201-3344', email: 'pedidos@refresquera-centro.mx', presaleDays: ['lunes', 'jueves'], deliveryDays: ['martes', 'viernes'] },
  { name: 'Botanas y Frituras López', phone: '555-410-8890', email: 'ventas@botanaslopez.mx', presaleDays: ['martes'], deliveryDays: ['miercoles'] },
  { name: 'Lácteos La Vaquita', phone: '555-322-1100', email: 'rutas@lavaquita.mx', presaleDays: ['lunes', 'miercoles', 'viernes'], deliveryDays: ['martes', 'jueves', 'sabado'] },
  { name: 'Panificadora San Miguel', phone: '555-778-0021', email: 'contacto@pansanmiguel.mx', presaleDays: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'], deliveryDays: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'] },
  { name: 'Abarrotera Mayorista Hernández', phone: '555-905-6612', email: 'mayoreo@abarrotera-hdz.mx', presaleDays: ['miercoles'], deliveryDays: ['jueves'] },
  { name: 'Productos de Limpieza Brillo', phone: '555-640-7733', email: 'pedidos@limpiezabrillo.mx', presaleDays: ['viernes'], deliveryDays: ['lunes'] },
];

// [nombre, categoría, proveedor (índice), costo, tipo, ganancia, stock, mínimo, unidad]
const PRODUCTS = [
  ['Refresco de cola 600 ml', 'Bebidas', 0, 13.5, 'porcentaje', 30, 48, 12, 'pieza'],
  ['Refresco de cola 2 L', 'Bebidas', 0, 29, 'porcentaje', 25, 24, 6, 'pieza'],
  ['Refresco de naranja 600 ml', 'Bebidas', 0, 12, 'porcentaje', 30, 30, 8, 'pieza'],
  ['Agua natural 1 L', 'Bebidas', 0, 8, 'monto_fijo', 5, 40, 10, 'pieza'],
  ['Jugo de mango 1 L', 'Bebidas', 0, 18, 'porcentaje', 30, 15, 5, 'pieza'],
  ['Bebida energizante 473 ml', 'Bebidas', 0, 24, 'porcentaje', 25, 4, 6, 'pieza'],
  ['Papas fritas sal 45 g', 'Botanas', 1, 13, 'porcentaje', 35, 36, 10, 'pieza'],
  ['Papas fritas chile y limón 45 g', 'Botanas', 1, 13, 'porcentaje', 35, 30, 10, 'pieza'],
  ['Cacahuates japoneses 100 g', 'Botanas', 1, 10, 'monto_fijo', 6, 20, 6, 'pieza'],
  ['Totopos de maíz 200 g', 'Botanas', 1, 22, 'porcentaje', 30, 3, 5, 'pieza'],
  ['Leche entera 1 L', 'Lácteos', 2, 22, 'porcentaje', 18, 30, 12, 'litro'],
  ['Leche deslactosada 1 L', 'Lácteos', 2, 24, 'porcentaje', 18, 18, 8, 'litro'],
  ['Yogur bebible fresa 250 g', 'Lácteos', 2, 9, 'monto_fijo', 4, 24, 8, 'pieza'],
  ['Queso panela 400 g', 'Lácteos', 2, 52, 'porcentaje', 25, 8, 4, 'pieza'],
  ['Crema ácida 200 ml', 'Lácteos', 2, 17, 'porcentaje', 25, 2, 4, 'pieza'],
  ['Pan blanco de caja grande', 'Panadería', 3, 38, 'porcentaje', 20, 12, 4, 'pieza'],
  ['Pan dulce (concha)', 'Panadería', 3, 7, 'monto_fijo', 4, 25, 10, 'pieza'],
  ['Tortillas de harina 10 pzas', 'Panadería', 3, 20, 'porcentaje', 25, 10, 4, 'pieza'],
  ['Arroz súper extra 1 kg', 'Abarrotes', 4, 24, 'porcentaje', 25, 20, 6, 'kilo'],
  ['Frijol negro 1 kg', 'Abarrotes', 4, 32, 'porcentaje', 22, 15, 6, 'kilo'],
  ['Azúcar estándar 1 kg', 'Abarrotes', 4, 26, 'porcentaje', 20, 18, 6, 'kilo'],
  ['Aceite vegetal 1 L', 'Abarrotes', 4, 38, 'porcentaje', 20, 14, 5, 'litro'],
  ['Atún en agua 140 g', 'Abarrotes', 4, 17, 'porcentaje', 30, 30, 10, 'pieza'],
  ['Sopa de pasta 200 g', 'Abarrotes', 4, 7, 'monto_fijo', 4, 40, 12, 'pieza'],
  ['Huevo blanco 12 pzas', 'Abarrotes', 4, 36, 'porcentaje', 20, 10, 5, 'caja'],
  ['Café soluble 100 g', 'Abarrotes', 4, 48, 'porcentaje', 25, 9, 3, 'pieza'],
  ['Detergente en polvo 1 kg', 'Limpieza', 5, 34, 'porcentaje', 25, 12, 4, 'kilo'],
  ['Cloro 1 L', 'Limpieza', 5, 14, 'porcentaje', 30, 16, 5, 'litro'],
  ['Lavatrastes líquido 750 ml', 'Limpieza', 5, 28, 'porcentaje', 25, 10, 4, 'pieza'],
  ['Papel higiénico 4 rollos', 'Higiene personal', 4, 26, 'porcentaje', 25, 18, 6, 'pieza'],
  ['Jabón de tocador 150 g', 'Higiene personal', 4, 14, 'porcentaje', 30, 20, 6, 'pieza'],
  ['Pasta dental 100 ml', 'Higiene personal', 4, 25, 'porcentaje', 30, 12, 4, 'pieza'],
  ['Chocolate con cacahuate 40 g', 'Dulcería', 1, 11, 'porcentaje', 35, 30, 10, 'pieza'],
  ['Paleta de caramelo', 'Dulcería', 1, 2.5, 'monto_fijo', 1.5, 100, 20, 'pieza'],
  ['Chicles menta 10 pzas', 'Dulcería', 1, 9, 'porcentaje', 35, 1, 5, 'pieza'],
];

// EAN-13 válido con prefijo 750 (México) y un rango propio de la demo.
const ean13 = (index) => {
  const base = `750990000${String(index + 1).padStart(3, '0')}`;
  const sum = [...base].reduce((acc, digit, i) => acc + Number(digit) * (i % 2 === 0 ? 1 : 3), 0);
  return `${base}${(10 - (sum % 10)) % 10}`;
};

// Pseudoaleatorio con semilla: cada corrida genera el mismo historial.
let seed = 20261215;
const random = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const pick = (list) => list[Math.floor(random() * list.length)];
const between = (min, max) => min + Math.floor(random() * (max - min + 1));
const money = (value) => Math.round(value * 100) / 100;

const upsertByName = async (Model, data) =>
  Model.findOneAndUpdate({ name: data.name }, { $set: data }, {
    new: true,
    upsert: true,
    runValidators: true,
    collation: { locale: 'es', strength: 2 },
  });

const seedCatalog = async () => {
  const categories = {};
  for (const name of CATEGORIES) {
    categories[name] = await upsertByName(Category, { name });
  }

  const providers = [];
  for (const provider of PROVIDERS) {
    providers.push(await upsertByName(Provider, provider));
  }

  const products = [];
  for (const [index, row] of PRODUCTS.entries()) {
    const [name, category, provider, cost, profitType, profitValue, stock, minStock, unit] = row;
    const barcode = ean13(index);
    const doc = (await Product.findOne({ barcode })) || new Product({ barcode });
    doc.set({
      name,
      category: categories[category]._id,
      provider: providers[provider]._id,
      cost,
      profitType,
      profitValue,
      stock,
      minStock,
      unit,
      active: true,
    });
    await doc.save(); // el hook pre('validate') calcula salePrice
    products.push(doc);
  }

  return { categories: Object.keys(categories).length, providers: providers.length, products };
};

const seedSales = async (products) => {
  const cashier =
    (await User.findOne({ role: 'cajero', active: true })) ||
    (await User.findOne({ role: 'admin', active: true }));
  if (!cashier) {
    throw new Error('No hay usuarios. Corre primero: npm run seed:users');
  }

  await Sale.deleteMany({ ticketNumber: new RegExp(`^${DEMO_TICKET_PREFIX}`) });

  // Productos "estrella" salen más seguido para que el Top de productos se vea natural.
  const weighted = products.flatMap((p, i) => (i < 8 || i === 10 || i === 16 || i === 23 ? [p, p, p] : [p]));
  const sales = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let daysAgo = HISTORY_DAYS; daysAgo >= 1; daysAgo -= 1) {
    const day = new Date(today);
    day.setDate(day.getDate() - daysAgo);
    const weekend = [0, 6].includes(day.getDay());
    const ticketsToday = between(weekend ? 18 : 10, weekend ? 28 : 18);

    for (let t = 0; t < ticketsToday; t += 1) {
      const createdAt = new Date(day);
      createdAt.setHours(between(8, 21), between(0, 59), between(0, 59), 0);

      const lines = new Map();
      for (let n = between(1, 4); n > 0; n -= 1) {
        const product = pick(weighted);
        lines.set(String(product._id), { product, quantity: (lines.get(String(product._id))?.quantity || 0) + between(1, 3) });
      }

      const items = [...lines.values()].map(({ product, quantity }) => ({
        product: product._id,
        barcode: product.barcode,
        name: product.name,
        quantity,
        unitCost: product.cost,
        unitPrice: product.salePrice,
        subtotal: money(product.salePrice * quantity),
      }));
      const total = money(items.reduce((acc, item) => acc + item.subtotal, 0));

      const roll = random();
      let paymentMethod = 'efectivo';
      let payment;
      if (roll < 0.6) {
        const received = total <= 20 ? 20 : total <= 50 ? 50 : total <= 100 ? 100 : total <= 200 ? 200 : 500;
        payment = { cash: total, card: 0, received, change: money(received - total) };
      } else if (roll < 0.9) {
        paymentMethod = 'tarjeta';
        payment = { cash: 0, card: total, received: 0, change: 0 };
      } else {
        paymentMethod = 'mixto';
        const cash = money(Math.min(total - 0.01, Math.floor(total / 2)));
        payment = { cash, card: money(total - cash), received: cash, change: 0 };
      }

      sales.push({
        ticketNumber: `${DEMO_TICKET_PREFIX}${day.toISOString().slice(0, 10).replaceAll('-', '')}-${String(t + 1).padStart(3, '0')}`,
        cashier: cashier._id,
        items,
        paymentMethod,
        payment,
        total,
        createdAt,
        updatedAt: createdAt,
      });
    }
  }

  // timestamps:false en la inserción para respetar las fechas históricas.
  await Sale.insertMany(sales, { timestamps: false });
  return sales;
};

const run = async () => {
  await connectDB();
  try {
    const catalog = await seedCatalog();
    console.log(`[SEED] Categorías: ${catalog.categories} | Proveedores: ${catalog.providers} | Productos: ${catalog.products.length}`);
    const lowStock = catalog.products.filter((p) => p.stock <= p.minStock).map((p) => p.name);
    console.log(`[SEED] Productos con stock bajo (para mostrar la alerta): ${lowStock.join(', ')}`);

    if (withSales) {
      const sales = await seedSales(catalog.products);
      const revenue = money(sales.reduce((acc, s) => acc + s.total, 0));
      console.log(`[SEED] Ventas de demo: ${sales.length} tickets en ${HISTORY_DAYS} días ($${revenue} MXN)`);
    }
  } finally {
    await disconnectDB();
  }
};

run().catch((error) => {
  console.error(`[SEED] Error al cargar la demo: ${error.message}`);
  process.exit(1);
});
