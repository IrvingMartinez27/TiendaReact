import { Wallet } from 'lucide-react';
import { formatMXN } from '../../utils/format.js';

export default function DebtorsSummaryCard({ totalPending, debtorsCount, loading = false }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
        <Wallet className="h-6 w-6" />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">Total pendiente por cobrar</p>
        <p className="text-2xl font-bold tracking-tight text-slate-900">
          {loading ? '—' : formatMXN(totalPending)}
        </p>
        <p className="text-xs text-slate-500">
          {loading ? 'Cargando...' : `${debtorsCount} ${debtorsCount === 1 ? 'deuda pendiente' : 'deudas pendientes'}`}
        </p>
      </div>
    </div>
  );
}
