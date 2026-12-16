import mongoose from 'mongoose';
import { roundMoney } from './Product.js';

const topProductSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    name: {
      type: String,
      required: [true, 'El nombre del producto destacado es obligatorio.'],
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'La cantidad vendida es obligatoria.'],
      min: [0, 'La cantidad vendida no puede ser negativa.'],
    },
    revenue: {
      type: Number,
      min: [0, 'El ingreso generado no puede ser negativo.'],
      default: 0,
      set: roundMoney,
    },
  },
  { _id: false }
);

const aiPredictionSchema = new mongoose.Schema(
  {
    available: {
      type: Boolean,
      default: false,
    },
    summary: {
      type: String,
      trim: true,
      default: '',
    },
    estimatedSales: {
      type: Number,
      default: null,
      set: (value) => (value === null || value === undefined ? null : roundMoney(value)),
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const shiftClosureSchema = new mongoose.Schema(
  {
    closedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'El administrador que realiza el corte es obligatorio.'],
    },
    periodStart: {
      type: Date,
      required: [true, 'La fecha de inicio del periodo de corte es obligatoria.'],
    },
    periodEnd: {
      type: Date,
      required: [true, 'La fecha de fin del periodo de corte es obligatoria.'],
      validate: {
        validator(value) {
          if (!this.periodStart || !value) {
            return true;
          }
          return value >= this.periodStart;
        },
        message: 'La fecha de fin del corte no puede ser anterior al inicio del periodo.',
      },
    },
    salesCount: {
      type: Number,
      required: [true, 'El total de ventas realizadas es obligatorio.'],
      min: [0, 'El total de ventas realizadas no puede ser negativo.'],
      default: 0,
    },
    productsSold: {
      type: Number,
      required: [true, 'El total de productos vendidos es obligatorio.'],
      min: [0, 'El total de productos vendidos no puede ser negativo.'],
      default: 0,
    },
    cashTotal: {
      type: Number,
      required: [true, 'El efectivo cobrado es obligatorio.'],
      min: [0, 'El efectivo cobrado no puede ser negativo.'],
      default: 0,
      set: roundMoney,
    },
    cardTotal: {
      type: Number,
      required: [true, 'La tarjeta cobrada es obligatoria.'],
      min: [0, 'La tarjeta cobrada no puede ser negativa.'],
      default: 0,
      set: roundMoney,
    },
    totalRevenue: {
      type: Number,
      required: [true, 'El total de ingresos es obligatorio.'],
      min: [0, 'El total de ingresos no puede ser negativo.'],
      default: 0,
      set: roundMoney,
    },
    totalCost: {
      type: Number,
      required: [true, 'El costo de productos es obligatorio.'],
      min: [0, 'El costo de productos no puede ser negativo.'],
      default: 0,
      set: roundMoney,
    },
    grossProfit: {
      type: Number,
      required: [true, 'La ganancia bruta es obligatoria.'],
      default: 0,
      set: roundMoney,
    },
    netProfit: {
      type: Number,
      required: [true, 'La ganancia neta es obligatoria.'],
      default: 0,
      set: roundMoney,
    },
    topProducts: {
      type: [topProductSchema],
      default: [],
      validate: {
        validator: (list) => !Array.isArray(list) || list.length <= 3,
        message: 'El corte solo puede registrar hasta el Top 3 de productos más vendidos.',
      },
    },
    nextShiftCash: {
      type: Number,
      required: [true, 'El efectivo en caja para el siguiente turno es obligatorio.'],
      min: [0, 'El efectivo para el siguiente turno no puede ser negativo.'],
      set: roundMoney,
    },
    aiPrediction: {
      type: aiPredictionSchema,
      default: () => ({
        available: false,
        summary: '',
        estimatedSales: null,
        reason: '',
      }),
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

shiftClosureSchema.index({ periodEnd: -1 });
shiftClosureSchema.index({ closedBy: 1, createdAt: -1 });

const ShiftClosure =
  mongoose.models.ShiftClosure || mongoose.model('ShiftClosure', shiftClosureSchema);

export default ShiftClosure;
