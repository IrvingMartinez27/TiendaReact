import { Eye, Loader2, Receipt } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../../utils/formatters.js';
import { getPaymentLabel } from '../pos/posUtils.js';

const METHOD_STYLES = {
    efectivo: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    tarjeta: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    mixto: 'bg-amber-50 text-amber-700 ring-amber-600/20',
};

export default function SalesTable({ sales, loading, onViewDetail }) {
    if (loading && sales.length === 0) {
        return (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-600">
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                Cargando ventas...
            </div>
        );
    }

    if (!loading && sales.length === 0) {
        return (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <Receipt className="h-9 w-9 text-slate-300" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-700">Todavía no hay ventas registradas</p>
                <p className="max-w-sm text-xs text-slate-500">
                    Las ventas que cobres en el punto de venta aparecerán aquí con su ticket, cajero y total.
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50">
                        <tr>
                            <th scope="col" className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Ticket
                            </th>
                            <th scope="col" className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Fecha
                            </th>
                            <th scope="col" className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Cajero
                            </th>
                            <th scope="col" className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Método de pago
                            </th>
                            <th scope="col" className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Total
                            </th>
                            <th scope="col" className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Acciones
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {sales.map((sale) => (
                            <tr key={sale.id} className="transition hover:bg-slate-50/70">
                                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium text-slate-700">
                                    {sale.ticketNumber || sale.id}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                                    {formatDateTime(sale.createdAt)}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                                    {sale.cashier?.name || 'Cajero no disponible'}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3">
                                    <span
                                        className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ${METHOD_STYLES[sale.paymentMethod] ?? 'bg-slate-100 text-slate-600 ring-slate-300'
                                            }`}
                                    >
                                        {getPaymentLabel(sale.paymentMethod)}
                                    </span>
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                                    {formatCurrency(sale.total)}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-right">
                                    <button
                                        type="button"
                                        onClick={() => onViewDetail(sale)}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                                    >
                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                        Ver detalle
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
