import 'dotenv/config';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { createSale } from '../services/sales.service.js';

const uri = process.env.MONGO_URI ?? '';
if (!uri.includes('pruebas')) {
    console.error('ABORTADO: MONGO_URI no apunta a una base de pruebas.');
    process.exit(1);
}

await mongoose.connect(uri);

const get = (name) => Product.findOne({ name });
const refresco = await get('PRUEBA Refresco');
const galletas = await get('PRUEBA Galletas');
const inactivo = await get('PRUEBA Inactivo');

const cashierId = new mongoose.Types.ObjectId();
const id = (p) => String(p._id);

const run = async (label, args, expected) => {
    try {
        const sale = await createSale({ cashierId, ...args });
        console.log(`${expected === 201 ? 'PASA' : 'FALLA'} | ${label} -> 201 total=${sale.total} cambio=${sale.payment.change}`);
    } catch (e) {
        const status = e.status ?? e.statusCode;
        console.log(`${status === expected ? 'PASA' : 'FALLA'} | ${label} -> ${status}: ${e.message}`);
    }
};

const stock = async (p) => (await Product.findById(p._id)).stock;
console.log('Stock inicial refresco:', await stock(refresco));

await run('Efectivo válido (2 refrescos, recibe 100)',
    { items: [{ productId: id(refresco), quantity: 2 }], paymentMethod: 'efectivo', payment: { received: 100 } }, 201);
console.log('Stock refresco tras venta:', await stock(refresco), '(esperado 8)');

await run('Tarjeta válida',
    { items: [{ productId: id(galletas), quantity: 1 }], paymentMethod: 'tarjeta' }, 201);
await run('Mixto válido (7 + 5 = 12)',
    { items: [{ productId: id(refresco), quantity: 1 }], paymentMethod: 'mixto', payment: { cash: 7, card: 5 } }, 201);

await run('Carrito vacío',
    { items: [], paymentMethod: 'efectivo', payment: { received: 10 } }, 422);
await run('Producto inactivo',
    { items: [{ productId: id(inactivo), quantity: 1 }], paymentMethod: 'tarjeta' }, 422);

const antes = await stock(refresco);
await run('Stock insuficiente (999)',
    { items: [{ productId: id(refresco), quantity: 999 }], paymentMethod: 'tarjeta' }, 422);
console.log('Stock sin cambio:', (await stock(refresco)) === antes ? 'SÍ' : 'NO (ERROR)');

await run('Efectivo insuficiente',
    { items: [{ productId: id(refresco), quantity: 1 }], paymentMethod: 'efectivo', payment: { received: 1 } }, 422);
await run('Mixto descuadrado (5 + 5 ≠ 12)',
    { items: [{ productId: id(refresco), quantity: 1 }], paymentMethod: 'mixto', payment: { cash: 5, card: 5 } }, 422);
await run('ID inválido',
    { items: [{ productId: 'abc', quantity: 1 }], paymentMethod: 'tarjeta' }, 400);

await mongoose.disconnect();