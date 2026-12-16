import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { formatDateTime } from '../../utils/format.js';
import Modal from '../common/Modal.jsx';
import ShiftMetricsGrid from './ShiftMetricsGrid.jsx';
import TopProductsList from './TopProductsList.jsx';

export default function ShiftSummaryModal({ open, preview, loading = false, error = '', onClose, onNext }) {
  return (
    <Modal
      open={open}
      size="lg"
      title="Finalizar turno"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={loading || !preview}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>Siguiente</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </>
      }
    >
      {loading && (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Consolidando ventas del turno...</span>
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && preview && (
        <div className="space-y-5">
          <p className="text-xs text-slate-500">
            Ventas desde <strong>{formatDateTime(preview.periodStart)}</strong>
            {preview.lastClosureAt ? ' (último corte)' : ' (inicio del día)'} hasta{' '}
            <strong>{formatDateTime(preview.periodEnd)}</strong>.
          </p>
          <ShiftMetricsGrid summary={preview} />
          <TopProductsList products={preview.topProducts} />
        </div>
      )}
    </Modal>
  );
}
