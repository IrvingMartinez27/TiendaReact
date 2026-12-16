import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, ShieldAlert } from 'lucide-react';
import Modal from '../common/Modal.jsx';

export default function NextShiftCashModal({
  open,
  onBack,
  onClose,
  onConfirm,
  loading = false,
  error = '',
}) {
  const [amount, setAmount] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (open) {
      setAmount('');
      setLocalError('');
    }
  }, [open]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;

    const numericAmount = Number(amount);
    if (amount.trim() === '' || !Number.isFinite(numericAmount) || numericAmount < 0) {
      setLocalError('Captura el efectivo en caja para el siguiente turno (cero o mayor).');
      return;
    }

    setLocalError('');
    await onConfirm(numericAmount);
  };

  const visibleError = localError || error;

  return (
    <Modal
      open={open}
      title="Efectivo para el siguiente turno"
      onClose={loading ? undefined : onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onBack}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Atrás</span>
          </button>
          <button
            type="submit"
            form="next-shift-cash-form"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? 'Guardando corte...' : 'Finalizar turno'}</span>
          </button>
        </>
      }
    >
      <form id="next-shift-cash-form" className="space-y-4" onSubmit={handleSubmit} noValidate>
        {visibleError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{visibleError}</span>
          </div>
        )}

        <div>
          <label htmlFor="next-shift-cash" className="block text-sm font-medium text-slate-700">
            Cantidad de efectivo en caja (MXN)
          </label>
          <input
            id="next-shift-cash"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={loading}
            placeholder="0.00"
            autoFocus
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Al finalizar se guarda el corte y se genera la predicción de ventas para mañana.
          </p>
        </div>
      </form>
    </Modal>
  );
}
