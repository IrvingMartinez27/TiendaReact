import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { roundMoney } from './Product.js';

export const PAYMENT_METHODS = ['efectivo', 'tarjeta', 'mixto'];

export const generateTicketNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `TKT-${timestamp}-${suffix}`;
};

const saleItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'La referencia al producto es obligatoria.'],
    },
    barcode: {
      type: String,
      trim: true,
      default: '',
    },
    name: {
      type: String,
      required: [true, 'El nombre del producto vendido es obligatorio.'],
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'La cantidad es obligatoria.'],
      min: [1, 'La cantidad mínima por producto es 1.'],
    },
    unitCost: {
      type: Number,
      required: [true, 'El costo unitario del producto es obligatorio.'],
      min: [0, 'El costo unitario no puede ser negativo.'],
      set: roundMoney,
    },
    unitPrice: {
      type: Number,
      required: [true, 'El precio unitario de venta es obligatorio.'],
      min: [0, 'El precio unitario no puede ser negativo.'],
      set: roundMoney,
    },
    subtotal: {
      type: Number,
      required: [true, 'El subtotal del renglón es obligatorio.'],
      min: [0, 'El subtotal no puede ser negativo.'],
      set: roundMoney,
    },
  },
  { _id: false }
);

const salePaymentSchema = new mongoose.Schema(
  {
    cash: {
      type: Number,
      min: [0, 'El monto aplicado en efectivo no puede ser negativo.'],
      default: 0,
      set: roundMoney,
    },
    card: {
      type: Number,
      min: [0, 'El monto aplicado con tarjeta no puede ser negativo.'],
      default: 0,
      set: roundMoney,
    },
    received: {
      type: Number,
      min: [0, 'El monto recibido no puede ser negativo.'],
      default: 0,
      set: roundMoney,
    },
    change: {
      type: Number,
      min: [0, 'El cambio entregado no puede ser negativo.'],
      default: 0,
      set: roundMoney,
    },
  },
  { _id: false }
);

const saleSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      required: [true, 'El folio del ticket es obligatorio.'],
      trim: true,
      default: generateTicketNumber,
    },
    cashier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'El cajero que realizó la venta es obligatorio.'],
    },
    items: {
      type: [saleItemSchema],
      required: [true, 'La venta debe incluir al menos un producto.'],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'La venta debe incluir al menos un producto.',
      },
    },
    paymentMethod: {
      type: String,
      required: [true, 'El método de pago es obligatorio.'],
      enum: {
        values: PAYMENT_METHODS,
        message: 'El método de pago debe ser "efectivo", "tarjeta" o "mixto".',
      },
    },
    payment: {
      type: salePaymentSchema,
      required: [true, 'El desglose de pago es obligatorio.'],
      default: () => ({ cash: 0, card: 0, received: 0, change: 0 }),
    },
    total: {
      type: Number,
      required: [true, 'El total de la venta es obligatorio.'],
      min: [0.01, 'El total de la venta debe ser mayor a $0.00.'],
      set: roundMoney,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

saleSchema.index({ ticketNumber: 1 }, { unique: true });
saleSchema.index({ createdAt: -1 });
saleSchema.index({ cashier: 1, createdAt: -1 });

const Sale = mongoose.models.Sale || mongoose.model('Sale', saleSchema);

export default Sale;
