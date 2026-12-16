import { useEffect, useState } from 'react';
import { Loader2, Plus, Save, X } from 'lucide-react';

export default function CategoryForm({
  editingCategory = null,
  submitting = false,
  onSubmit,
  onCancelEdit,
}) {
  const [name, setName] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    setName(editingCategory ? editingCategory.name : '');
    setLocalError('');
  }, [editingCategory]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = name.trim();

    if (trimmed.length < 2) {
      setLocalError('Ingresa un nombre de categoría de al menos 2 caracteres.');
      return;
    }

    setLocalError('');
    const ok = await onSubmit({ name: trimmed });
    if (ok && !editingCategory) {
      setName('');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      noValidate
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="category-name"
            className="block text-sm font-medium text-slate-700"
          >
            {editingCategory ? 'Editar nombre de categoría' : 'Nueva categoría'}
          </label>
          <input
            id="category-name"
            name="name"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (localError) setLocalError('');
            }}
            disabled={submitting}
            placeholder="Ej. Bebidas, Lácteos, Botanas..."
            maxLength={80}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
          />
        </div>

        <div className="flex items-center gap-2">
          {editingCategory && (
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              <X className="h-4 w-4" />
              <span>Cancelar</span>
            </button>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Guardando...</span>
              </>
            ) : editingCategory ? (
              <>
                <Save className="h-4 w-4" />
                <span>Guardar cambios</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                <span>Agregar categoría</span>
              </>
            )}
          </button>
        </div>
      </div>

      {localError && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
          {localError}
        </p>
      )}
    </form>
  );
}
