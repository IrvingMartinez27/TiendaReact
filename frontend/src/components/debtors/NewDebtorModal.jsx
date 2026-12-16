import { useEffect, useState } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import Modal from '../common/Modal.jsx';

const MIN_AMOUNT = 0.01;

const INPUT_CLASSES =
  'mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100';

export default function NewDebtorModal({ open, onClose, onSubmit, loading = false, error = '' }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (open) {
      setName('');
      setAmount('');
      setNotes('');
      setLocalError('');
    }
  }, [open]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;

    const trimmedName = name.trim();
    const numericAmount = Number(amount);

    if (!trimmedName) {
      setLocalError('Ingresa el nombre de la persona deudora.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount < MIN_AMOUNT) {
      setLocalError('La cantidad debe ser de al menos $0.01.');
      return;
    }

    setLocalError('');
    await onSubmit({ name: trimmedName, amount: numericAmount, notes: notes.trim() });
  };

  const visibleError = localError || error;

  return (
    <Modal
      open={open}
      title="Nueva persona deudora"
      onClose={loading ? undefined : onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="new-debtor-form"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Guardar</span>
          </button>
        </>
      }
    >
      <form id="new-debtor-form" className="space-y-4" onSubmit={handleSubmit} noValidate>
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
          <label htmlFor="debtor-name" className="block text-sm font-medium text-slate-700">
            Nombre
          </label>
          <input
            id="debtor-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
            placeholder="Ej. Doña Mary"
            className={INPUT_CLASSES}
          />
        </div>

        <div>
          <label htmlFor="debtor-amount" className="block text-sm font-medium text-slate-700">
            Cantidad que debe (MXN)
          </label>
          <input
            id="debtor-amount"
            type="number"
            inputMode="decimal"
            min={MIN_AMOUNT}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={loading}
            placeholder="0.00"
            className={INPUT_CLASSES}
          />
        </div>

        <div>
          <label htmlFor="debtor-notes" className="block text-sm font-medium text-slate-700">
            Notas <span className="font-normal text-slate-400">(opcional)</span>
          </label>
          <textarea
            id="debtor-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={loading}
            className={INPUT_CLASSES}
          />
        </div>
      </form>
    </Modal>
  );
}
