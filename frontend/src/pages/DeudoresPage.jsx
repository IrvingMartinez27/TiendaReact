import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, UserPlus } from 'lucide-react';
import DebtorsSummaryCard from '../components/debtors/DebtorsSummaryCard.jsx';
import DebtorsTable from '../components/debtors/DebtorsTable.jsx';
import NewDebtorModal from '../components/debtors/NewDebtorModal.jsx';
import {
  createDebtorRequest,
  fetchDebtorsRequest,
  payDebtorRequest,
} from '../services/debtors.service.js';

const PAGE_SIZE = 20;

const getApiMessage = (err, fallback) => err?.response?.data?.error?.message || fallback;

export default function DeudoresPage() {
  const [debtors, setDebtors] = useState([]);
  const [totalPending, setTotalPending] = useState(0);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [payingId, setPayingId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchDebtorsRequest({
          page,
          limit: PAGE_SIZE,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        const nextPagination = data.pagination ?? {
          page,
          limit: PAGE_SIZE,
          total: data.debtors?.length || 0,
          totalPages: 1,
        };

        // Si al liquidar la última deuda de una página quedó vacía, regresa una página.
        if ((data.debtors?.length || 0) === 0 && page > 1) {
          setPage(Math.min(page - 1, nextPagination.totalPages));
          return;
        }

        setDebtors(data.debtors || []);
        setTotalPending(data.totalPending || 0);
        setPagination(nextPagination);
        setError('');
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(getApiMessage(err, 'No se pudieron cargar los deudores.'));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();

    return () => controller.abort();
  }, [page, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > pagination.totalPages || nextPage === page) return;
    setPage(nextPage);
  };

  const handleOpenModal = () => {
    setSaveError('');
    setModalOpen(true);
  };

  const handleCloseModal = useCallback(() => setModalOpen(false), []);

  const handleCreateDebtor = async (payload) => {
    setSaving(true);
    setSaveError('');
    try {
      await createDebtorRequest(payload);
      setModalOpen(false);
      if (page === 1) reload();
      else setPage(1);
    } catch (err) {
      setSaveError(getApiMessage(err, 'No se pudo registrar a la persona deudora.'));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaid = async (debtor) => {
    setPayingId(debtor._id);
    setError('');
    try {
      await payDebtorRequest(debtor._id);
      reload();
    } catch (err) {
      setError(getApiMessage(err, 'No se pudo liquidar la deuda.'));
    } finally {
      setPayingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Deudores</h2>
          <p className="text-sm text-slate-500">Clientes con cuenta pendiente (fiado).</p>
        </div>
        <button
          type="button"
          onClick={handleOpenModal}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700"
        >
          <UserPlus className="h-4 w-4" />
          <span>Nueva persona deudora</span>
        </button>
      </div>

      <DebtorsSummaryCard
        totalPending={totalPending}
        debtorsCount={pagination.total}
        loading={loading && debtors.length === 0}
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <DebtorsTable
        debtors={debtors}
        loading={loading && debtors.length === 0}
        payingId={payingId}
        onMarkPaid={handleMarkPaid}
      />

      {pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-xs">
          <span>
            Página <strong>{pagination.page}</strong> de <strong>{pagination.totalPages}</strong> ·{' '}
            {pagination.total} deudas pendientes
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1 || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= pagination.totalPages || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Siguiente</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <NewDebtorModal
        open={modalOpen}
        onClose={handleCloseModal}
        onSubmit={handleCreateDebtor}
        loading={saving}
        error={saveError}
      />
    </section>
  );
}
