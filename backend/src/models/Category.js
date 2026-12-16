import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre de la categoría es obligatorio.'],
      trim: true,
      minlength: [2, 'El nombre de la categoría debe tener al menos 2 caracteres.'],
      maxlength: [80, 'El nombre de la categoría no puede exceder 80 caracteres.'],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

categorySchema.index(
  { name: 1 },
  {
    unique: true,
    collation: { locale: 'es', strength: 2 },
  }
);

const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);

export default Category;
