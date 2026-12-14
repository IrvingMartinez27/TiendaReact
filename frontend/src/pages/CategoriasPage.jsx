import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Search, Tag } from 'lucide-react';
import CategoryForm from '../components/categories/CategoryForm.jsx';
import CategoryTable from '../components/categories/CategoryTable.jsx';
import {
  createCategory,
  deleteCategory,
  extractApiErrorMessage,
  fetchCategories,
  updateCategory,
} from '../services/category.service.js';

export default function CategoriasPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchCategories();
      setCategories(data.categories || []);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'No se pudieron cargar las categorías.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const init = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchCategories();
        if (!active) return;
        setCategories(data.categories || []);
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err, 'No se pudieron cargar las categorías.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    init();

    return () => {
      active = false;
    };
  }, []);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return categories;
    return categories.filter((item) => item.name.toLowerCase().includes(query));
  }, [categories, search]);

  const handleSubmit = useCallback(
    async ({ name }) => {
      setSubmitting(true);
      setError('');
      setSuccess('');

      try {
        if (editingCategory) {
          const data = await updateCategory(editingCategory.id, { name });
          setSuccess(data.message || 'Categoría actualizada correctamente.');
          setEditingCategory(null);
        } else {
          const data = await createCategory({ name });
          setSuccess(data.message || 'Categoría registrada correctamente.');
        }
        await loadCategories();
        return true;
      } catch (err) {
        setError(extractApiErrorMessage(err, 'No se pudo guardar la categoría.'));
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [editingCategory, loadCategories]
  );

  const handleDelete = useCallback(
    async (category) => {
      setDeletingId(category.id);
      setError('');
      setSuccess('');

      try {
        const data = await deleteCategory(category.id);
        setSuccess(data.message || 'Categoría eliminada correctamente.');
        if (editingCategory?.id === category.id) {
          setEditingCategory(null);
        }
        await loadCategories();
      } catch (err) {
        setError(extractApiErrorMessage(err, 'No se pudo eliminar la categoría.'));
      } finally {
        setDeletingId(null);
      }
    },
    [editingCategory, loadCategories]
  );

  const handleEdit = useCallback((category) => {
    setEditingCategory(category);
    setError('');
    setSuccess('');
  }, []);

  const handleCancelEdit = useCallback(() => {
    setEditingCategory(null);
    setError('');
  }, []);

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
            <Tag className="h-4 w-4" />
            <span>Catálogos comerciales</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Categorías</h1>
          <p className="mt-1 text-sm text-slate-600">
            Administra las categorías del catálogo de productos. Las categorías con productos asociados no pueden eliminarse.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-right shadow-xs">
          <p className="text-xs text-slate-500">Total registradas</p>
          <p className="text-lg font-bold text-slate-900">{categories.length}</p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <CategoryForm
        editingCategory={editingCategory}
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancelEdit={handleCancelEdit}
      />

      <div className="space-y-3">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar categoría por nombre..."
            aria-label="Buscar categoría"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <CategoryTable
          categories={filteredCategories}
          loading={loading}
          deletingId={deletingId}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </div>
    </section>
  );
}
