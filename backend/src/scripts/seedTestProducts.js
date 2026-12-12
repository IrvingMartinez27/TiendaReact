import 'dotenv/config';
import mongoose from 'mongoose';
import Product from '../models/Product.js';

// Seguridad: solo corre contra una base de pruebas.
const uri = process.env.MONGO_URI ?? '';
if (!uri.includes('pruebas')) {
    console.error('ABORTADO: MONGO_URI no apunta a una base de pruebas.');
    process.exit(1);
}

await mongoose.connect(uri);

const category = new mongoose.Types.ObjectId();
const provider = new mongoose.Types.ObjectId();

await Product.deleteMany({ name: /^PRUEBA/ });

const base = { category, provider, profitType: 'porcentaje', profitValue: 20, minStock: 1, unit: 'pieza' };

const created = await Product.create([
    { ...base, name: 'PRUEBA Refresco', barcode: '9990000000001', cost: 10, stock: 10, active: true },
    { ...base, name: 'PRUEBA Galletas', barcode: '9990000000002', cost: 15, stock: 5, active: true },
    { ...base, name: 'PRUEBA Inactivo', barcode: '9990000000003', cost: 8, stock: 10, active: false },
    { ...base, name: 'PRUEBA Ultima unidad', barcode: '9990000000004', cost: 20, stock: 1, active: true },
]);

for (const p of created) {
    console.log(`${p.name} | id: ${p._id} | precio: ${p.salePrice} | stock: ${p.stock} | activo: ${p.active}`);
}

await mongoose.disconnect();