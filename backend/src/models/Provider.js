import mongoose from 'mongoose';

export const WEEK_DAYS = [
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
  'domingo',
];

const normalizeDay = (day) => {
  if (typeof day !== 'string') {
    return day;
  }

  return day
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
};

const normalizeDayList = (days) => {
  if (!Array.isArray(days)) {
    return days;
  }

  return [...new Set(days.map(normalizeDay))];
};

const dayArrayField = (label) => ({
  type: [
    {
      type: String,
      enum: {
        values: WEEK_DAYS,
        message: `El día "{VALUE}" no es válido para ${label}. Usa días de lunes a domingo.`,
      },
    },
  ],
  default: [],
  set: normalizeDayList,
});

const providerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre del proveedor es obligatorio.'],
      trim: true,
      minlength: [2, 'El nombre del proveedor debe tener al menos 2 caracteres.'],
      maxlength: [120, 'El nombre del proveedor no puede exceder 120 caracteres.'],
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, 'El teléfono no puede exceder 30 caracteres.'],
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      validate: {
        validator: (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        message: 'El formato del correo electrónico no es válido.',
      },
    },
    presaleDays: dayArrayField('días de preventa'),
    deliveryDays: dayArrayField('días de reparto'),
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

providerSchema.index({ name: 1 });

const Provider = mongoose.models.Provider || mongoose.model('Provider', providerSchema);

export default Provider;
