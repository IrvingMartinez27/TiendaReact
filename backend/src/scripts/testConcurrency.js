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

const product = await Product.findOne({ name: 'PRUEBA Ultima unidad' });
await Product.updateOne({ _id: product._id }, { stock: 1 });

const cashierId = new mongoose.Types.ObjectId();
const attempt = () =>
    createSale({
        items: [{ productId: String(product._id), quantity: 1 }],
        paymentMethod: 'tarjeta',
        cashierId,
    }).then(() => 'OK', (e) => `RECHAZADA (${e.status}): ${e.message}`);

const results = await Promise.all([attempt(), attempt(), attempt()]);
console.log(results);

const after = await Product.findById(product._id);
console.log('Stock final:', after.stock, after.stock >= 0 ? '(correcto, nunca negativo)' : '(ERROR)');

await mongoose.disconnect();