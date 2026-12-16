import mongoose from 'mongoose';

export const PROFIT_TYPES = ['porcentaje', 'monto_fijo'];
export const PRODUCT_UNITS = ['pieza', 'kilo', 'litro', 'caja'];

export const roundMoney = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return value;
  }
  return Math.round((numeric + Number.EPSILON) * 100) / 100;
};

export const calculateSalePrice = (cost, profitType, profitValue) => {
  const numericCost = Number(cost);
  const numericProfit = Number(profitValue);

  if (!Number.isFinite(numericCost) || !Number.isFinite(numericProfit)) {
    return NaN;
  }

  if (profitType === 'porcentaje') {
    return roundMoney(numericCost * (1 + numericProfit / 100));
  }

  if (profitType === 'monto_fijo') {
    return roundMoney(numericCost + numericProfit);
  }

  return NaN;
};

const normalizeOptionalBarcode = (value) => {
  if (value === null || value === undefined) {
    return undefined;
  }

  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const productSchema = new mongoose.Schema(
  {
    barcode: {
      type: String,
      trim: true,
      maxlength: [64, 'El código de barras no puede exceder 64 caracteres.'],
      set: normalizeOptionalBarcode,
    },
    name: {
      type: String,
      required: [true, 'El nombre del producto es obligatorio.'],
      trim: true,
      minlength: [2, 'El nombre del producto debe tener al menos 2 caracteres.'],
      maxlength: [150, 'El nombre del producto no puede exceder 150 caracteres.'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'La categoría del producto es obligatoria.'],
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: [true, 'El proveedor del producto es obligatorio.'],
    },
    cost: {
      type: Number,
      required: [true, 'El costo del proveedor es obligatorio.'],
      min: [0, 'El costo del proveedor no puede ser negativo.'],
      set: roundMoney,
    },
    profitType: {
      type: String,
      required: [true, 'El tipo de ganancia es obligatorio.'],
      enum: {
        values: PROFIT_TYPES,
        message: 'El tipo de ganancia debe ser "porcentaje" o "monto_fijo".',
      },
      default: 'porcentaje',
    },
    profitValue: {
      type: Number,
      required: [true, 'El valor de ganancia es obligatorio.'],
      min: [0, 'El valor de ganancia no puede ser negativo.'],
      set: roundMoney,
    },
    salePrice: {
      type: Number,
      required: [true, 'El precio de venta es obligatorio.'],
      min: [0, 'El precio de venta no puede ser negativo.'],
      set: roundMoney,
    },
    stock: {
      type: Number,
      required: [true, 'El stock actual es obligatorio.'],
      min: [0, 'El stock actual no puede ser negativo.'],
      default: 0,
    },
    minStock: {
      type: Number,
      required: [true, 'El stock mínimo es obligatorio.'],
      min: [0, 'El stock mínimo no puede ser negativo.'],
      default: 0,
    },
    unit: {
      type: String,
      required: [true, 'La unidad de medida es obligatoria.'],
      enum: {
        values: PRODUCT_UNITS,
        message: 'La unidad debe ser "pieza", "kilo", "litro" o "caja".',
      },
      default: 'pieza',
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

productSchema.pre('validate', function syncSalePrice(next) {
  if (
    typeof this.cost === 'number' &&
    Number.isFinite(this.cost) &&
    this.cost >= 0 &&
    typeof this.profitValue === 'number' &&
    Number.isFinite(this.profitValue) &&
    this.profitValue >= 0 &&
    PROFIT_TYPES.includes(this.profitType)
  ) {
    this.salePrice = calculateSalePrice(this.cost, this.profitType, this.profitValue);
  }

  next();
});

productSchema.index(
  { barcode: 1 },
  {
    unique: true,
    partialFilterExpression: { barcode: { $type: 'string', $gt: '' } },
  }
);
productSchema.index({ name: 1 });
productSchema.index({ category: 1 });
productSchema.index({ provider: 1 });
productSchema.index({ active: 1, stock: 1 });

const Product = mongoose.models.Product || mongoose.model('Product', productSchema);

export default Product;
