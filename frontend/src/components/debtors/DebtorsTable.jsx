import { CheckCircle2, Loader2 } from 'lucide-react';
import { formatDate, formatMXN } from '../../utils/format.js';

export default function DebtorsTable({ debtors, loading = false, payingId = null, onMarkPaid }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Cargando deudores...</span>
      </div>
    );
  }

  if (debtors.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
        No hay deudas pendientes por cobrar.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-4 py-3">Nombre</th>
            <th scope="col" className="px-4 py-3">Fecha</th>
            <th scope="col" className="px-4 py-3 text-right">Cantidad</th>
            <th scope="col" className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {debtors.map((debtor) => (
            <tr key={debtor._id} className="hover:bg-slate-50">
              <td className="px-4 py-3">
                <p className="font-medium text-slate-900">{debtor.name}</p>
                {debtor.notes && <p className="text-xs text-slate-500">{debtor.notes}</p>}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(debtor.createdAt)}</td>
              <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900">
                {formatMXN(debtor.amount)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => onMarkPaid(debtor)}
                  disabled={payingId !== null}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {payingId === debtor._id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  <span>Marcar pagada</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
