import mongoose from 'mongoose';
import { roundMoney } from './Product.js';

const debtorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre de la persona deudora es obligatorio.'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres.'],
      maxlength: [120, 'El nombre no puede exceder 120 caracteres.'],
    },
    amount: {
      type: Number,
      required: [true, 'La cantidad que debe es obligatoria.'],
      min: [0.01, 'La cantidad adeudada debe ser de al menos $0.01.'],
      set: roundMoney,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Las notas no pueden exceder 500 caracteres.'],
      default: '',
    },
    paid: {
      type: Boolean,
      default: false,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

debtorSchema.index({ paid: 1, createdAt: -1 });

const Debtor = mongoose.models.Debtor || mongoose.model('Debtor', debtorSchema);

export default Debtor;
