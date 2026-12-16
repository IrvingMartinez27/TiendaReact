import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, Search, Truck } from 'lucide-react';
import ProviderModal from '../components/providers/ProviderModal.jsx';
import ProviderTable from '../components/providers/ProviderTable.jsx';
import {
  createProvider,
  deleteProvider,
  extractApiErrorMessage,
  fetchProviders,
  updateProvider,
} from '../services/provider.service.js';

export default function ProveedoresPage() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProviders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchProviders();
      setProviders(data.providers || []);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'No se pudieron cargar los proveedores.'));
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
        const data = await fetchProviders();
        if (!active) return;
        setProviders(data.providers || []);
      } catch (err) {
        if (!active) return;
        setError(extractApiErrorMessage(err, 'No se pudieron cargar los proveedores.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    init();

    return () => {
      active = false;
    };
  }, []);

  const filteredProviders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return providers;
    return providers.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        (item.phone || '').toLowerCase().includes(query) ||
        (item.email || '').toLowerCase().includes(query)
    );
  }, [providers, search]);

  const handleOpenNew = useCallback(() => {
    setEditingProvider(null);
    setModalError('');
    setSuccess('');
    setModalOpen(true);
  }, []);

  const handleOpenEdit = useCallback((provider) => {
    setEditingProvider(provider);
    setModalError('');
    setSuccess('');
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    setEditingProvider(null);
    setModalError('');
  }, []);

  const handleSubmit = useCallback(
    async (payload) => {
      setSubmitting(true);
      setModalError('');
      setError('');
      setSuccess('');

      try {
        if (editingProvider) {
          const data = await updateProvider(editingProvider.id, payload);
          setSuccess(data.message || 'Proveedor actualizado correctamente.');
        } else {
          const data = await createProvider(payload);
          setSuccess(data.message || 'Proveedor registrado correctamente.');
        }
        setModalOpen(false);
        setEditingProvider(null);
        await loadProviders();
      } catch (err) {
        setModalError(extractApiErrorMessage(err, 'No se pudo guardar el proveedor.'));
      } finally {
        setSubmitting(false);
      }
    },
    [editingProvider, loadProviders]
  );

  const handleDelete = useCallback(
    async (provider) => {
      setDeletingId(provider.id);
      setError('');
      setSuccess('');

      try {
        const data = await deleteProvider(provider.id);
        setSuccess(data.message || 'Proveedor eliminado correctamente.');
        await loadProviders();
      } catch (err) {
        setError(extractApiErrorMessage(err, 'No se pudo eliminar el proveedor.'));
      } finally {
        setDeletingId(null);
      }
    },
    [loadProviders]
  );

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
            <Truck className="h-4 w-4" />
            <span>Catálogos comerciales</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Proveedores</h1>
          <p className="mt-1 text-sm text-slate-600">
            Controla tus proveedores, sus datos de contacto y los días de preventa y reparto.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
        >
          <Plus className="h-4 w-4" />
          <span>Nuevo proveedor</span>
        </button>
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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nombre, teléfono o correo..."
              aria-label="Buscar proveedor"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <p className="text-xs font-medium text-slate-500">
            {filteredProviders.length} de {providers.length} proveedor(es)
          </p>
        </div>

        <ProviderTable
          providers={filteredProviders}
          loading={loading}
          deletingId={deletingId}
          onEdit={handleOpenEdit}
          onDelete={handleDelete}
        />
      </div>

      <ProviderModal
        open={modalOpen}
        provider={editingProvider}
        submitting={submitting}
        error={modalError}
        onSubmit={handleSubmit}
        onClose={handleCloseModal}
      />
    </section>
  );
}
