import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, UserPlus } from 'lucide-react';
import DebtorsSummaryCard from '../components/debtors/DebtorsSummaryCard.jsx';
import DebtorsTable from '../components/debtors/DebtorsTable.jsx';
import NewDebtorModal from '../components/debtors/NewDebtorModal.jsx';
import {
  createDebtorRequest,
  fetchDebtorsRequest,
  payDebtorRequest,
} from '../services/debtors.service.js';

const getApiMessage = (err, fallback) => err?.response?.data?.error?.message || fallback;

export default function DeudoresPage() {
  const [debtors, setDebtors] = useState([]);
  const [totalPending, setTotalPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [payingId, setPayingId] = useState(null);

  const loadDebtors = useCallback(async () => {
    const data = await fetchDebtorsRequest();
    setDebtors(data.debtors || []);
    setTotalPending(data.totalPending || 0);
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await fetchDebtorsRequest();
        if (!active) return;
        setDebtors(data.debtors || []);
        setTotalPending(data.totalPending || 0);
        setError('');
      } catch (err) {
        if (!active) return;
        setError(getApiMessage(err, 'No se pudieron cargar los deudores.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, []);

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
      await loadDebtors();
      setModalOpen(false);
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
      await loadDebtors();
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

      <DebtorsSummaryCard totalPending={totalPending} debtorsCount={debtors.length} loading={loading} />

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
        loading={loading}
        payingId={payingId}
        onMarkPaid={handleMarkPaid}
      />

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
