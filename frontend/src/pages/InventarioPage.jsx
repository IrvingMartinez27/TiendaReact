import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Package,
  Plus,
  Search,
} from 'lucide-react';
import ProductModal from '../components/inventory/ProductModal.jsx';
import ProductTable from '../components/inventory/ProductTable.jsx';
import { fetchCategories } from '../services/category.service.js';
import {
  createProduct,
  deleteProduct,
  extractApiErrorMessage,
  fetchProducts,
  updateProduct,
  updateProductStatus,
} from '../services/product.service.js';
import { fetchProviders } from '../services/provider.service.js';

export default function InventarioPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProducts = useCallback(async (queryText = '') => {
    try {
      const data = await fetchProducts({ search: queryText });
      setProducts(data.products || []);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'No se pudo cargar el inventario.'));
    }
  }, []);

  useEffect(() => {
    let active = true;

    const init = async () => {
      setLoading(true);
      setError('');
      try {
        const [productsRes, categoriesRes, providersRes] = await Promise.all([
          fetchProducts(),
          fetchCategories(),
          fetchProviders(),
        ]);

        if (!active) return;
        setProducts(productsRes.products || []);
        setCategories(categoriesRes.categories || []);
        setProviders(providersRes.providers || []);
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err, 'No se pudo cargar el catálogo de inventario.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    init();

    return () => {
      active = false;
    };
  }, []);

  const displayedProducts = useMemo(() => {
    const term = search.trim();
    const termLower = term.toLowerCase();

    const filtered = products.filter((item) => {
      if (categoryFilter && item.categoryId !== categoryFilter) {
        return false;
      }
      if (statusFilter === 'active' && !item.active) return false;
      if (statusFilter === 'inactive' && item.active) return false;
      if (statusFilter === 'low_stock' && item.stock > item.minStock) return false;

      if (termLower) {
        const matchesBarcode = String(item.barcode || '').toLowerCase().includes(termLower);
        const matchesName = item.name.toLowerCase().includes(termLower);
        return matchesBarcode || matchesName;
      }
      return true;
    });

    if (!term) return filtered;

    // Prioriza coincidencia exacta de código de barras (RF-7)
    const getPriority = (item) => {
      const barcode = String(item.barcode || '');
      if (barcode && (barcode === term || barcode.toLowerCase() === termLower)) return 0;
      if (barcode && barcode.toLowerCase().startsWith(termLower)) return 1;
      if (item.name.toLowerCase().startsWith(termLower)) return 2;
      return 3;
    };

    return filtered.slice().sort((a, b) => {
      const diff = getPriority(a) - getPriority(b);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name, 'es');
    });
  }, [products, search, categoryFilter, statusFilter]);

  const summary = useMemo(() => {
    const activeCount = products.filter((item) => item.active).length;
    const lowStockCount = products.filter(
      (item) => item.active && item.stock <= item.minStock
    ).length;
    return {
      total: products.length,
      activeCount,
      lowStockCount,
    };
  }, [products]);

  const handleOpenNew = useCallback(() => {
    setEditingProduct(null);
    setModalError('');
    setSuccess('');
    setModalOpen(true);
  }, []);

  const handleOpenEdit = useCallback((product) => {
    setEditingProduct(product);
    setModalError('');
    setSuccess('');
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    setEditingProduct(null);
    setModalError('');
  }, []);

  const handleSubmit = useCallback(
    async (payload) => {
      setSubmitting(true);
      setModalError('');
      setError('');
      setSuccess('');

      try {
        if (editingProduct) {
          const data = await updateProduct(editingProduct.id, payload);
          setSuccess(data.message || 'Producto actualizado correctamente.');
        } else {
          const data = await createProduct(payload);
          setSuccess(data.message || 'Producto registrado correctamente.');
        }
        setModalOpen(false);
        setEditingProduct(null);
        await loadProducts();
      } catch (err) {
        setModalError(extractApiErrorMessage(err, 'No se pudo guardar el producto.'));
      } finally {
        setSubmitting(false);
      }
    },
    [editingProduct, loadProducts]
  );

  const handleToggleStatus = useCallback(
    async (product) => {
      setBusyId(product.id);
      setError('');
      setSuccess('');
      try {
        const data = await updateProductStatus(product.id, !product.active);
        setSuccess(data.message || 'Estado del producto actualizado.');
        await loadProducts();
      } catch (err) {
        setError(extractApiErrorMessage(err, 'No se pudo actualizar el estado del producto.'));
      } finally {
        setBusyId(null);
      }
    },
    [loadProducts]
  );

  const handleDelete = useCallback(
    async (product) => {
      setBusyId(product.id);
      setError('');
      setSuccess('');
      try {
        const data = await deleteProduct(product.id);
        setSuccess(data.message || 'Producto eliminado correctamente.');
        await loadProducts();
      } catch (err) {
        setError(extractApiErrorMessage(err, 'No se pudo eliminar el producto.'));
      } finally {
        setBusyId(null);
      }
    },
    [loadProducts]
  );

  return (
    <section className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
            <Package className="h-4 w-4" />
            <span>Catálogos comerciales</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Inventario</h1>
          <p className="mt-1 text-sm text-slate-600">
            Administra el catálogo de productos con cálculo automático de precio de venta y control de stock mínimo.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
        >
          <Plus className="h-4 w-4" />
          <span>Nuevo producto</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total de productos</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Productos activos</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{summary.activeCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Stock bajo o agotado</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{summary.lowStockCount}</p>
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

      <div className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por código de barras o nombre..."
                aria-label="Buscar producto"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filtrar por categoría"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="">Todas las categorías</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filtrar por estado"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="all">Todos los estados</option>
              <option value="active">Solo activos</option>
              <option value="inactive">Solo inactivos</option>
              <option value="low_stock">Stock bajo / agotado</option>
            </select>
          </div>

          <p className="text-xs font-medium text-slate-500">
            {displayedProducts.length} de {products.length} producto(s)
          </p>
        </div>

        <ProductTable
          products={displayedProducts}
          loading={loading}
          busyId={busyId}
          onEdit={handleOpenEdit}
          onToggleStatus={handleToggleStatus}
          onDelete={handleDelete}
        />
      </div>

      <ProductModal
        open={modalOpen}
        product={editingProduct}
        categories={categories}
        providers={providers}
        submitting={submitting}
        error={modalError}
        onSubmit={handleSubmit}
        onClose={handleCloseModal}
      />
    </section>
  );
}
