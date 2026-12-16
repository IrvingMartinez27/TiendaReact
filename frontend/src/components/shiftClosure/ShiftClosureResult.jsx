import { CheckCircle2, Info, Sparkles } from 'lucide-react';
import { formatDateTime, formatMXN } from '../../utils/format.js';
import ShiftMetricsGrid from './ShiftMetricsGrid.jsx';
import TopProductsList from './TopProductsList.jsx';

function AiPredictionCard({ prediction }) {
  if (!prediction?.available) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">Predicción con IA no disponible</p>
          <p className="mt-0.5 text-xs">
            {prediction?.reason || 'No fue posible generar la predicción de ventas.'} El corte se
            guardó correctamente.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50 px-4 py-3">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-violet-800">
        <Sparkles className="h-4 w-4" />
        <span>Predicción de ventas para mañana</span>
      </p>
      {prediction.estimatedSales !== null && prediction.estimatedSales !== undefined && (
        <p className="mt-1 text-2xl font-bold text-violet-900">
          {formatMXN(prediction.estimatedSales)}
        </p>
      )}
      {prediction.summary && <p className="mt-1 text-sm text-violet-800">{prediction.summary}</p>}
    </div>
  );
}

export default function ShiftClosureResult({ closure, prediction }) {
  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
        <div>
          <h3 className="text-base font-semibold text-slate-900">Corte guardado</h3>
          <p className="text-xs text-slate-500">
            Periodo del {formatDateTime(closure.periodStart)} al {formatDateTime(closure.periodEnd)}{' '}
            · Efectivo para el siguiente turno: <strong>{formatMXN(closure.nextShiftCash)}</strong>
          </p>
        </div>
      </div>

      <AiPredictionCard prediction={prediction} />
      <ShiftMetricsGrid summary={closure} />
      <TopProductsList products={closure.topProducts} />
    </div>
  );
}
