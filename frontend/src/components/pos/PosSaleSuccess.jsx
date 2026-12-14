import { CheckCircle2, Receipt } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMXN, getPaymentLabel } from './posUtils.js';

export default function PosSaleSuccess({ sale, onNewSale }) {
    if (!sale) {
        return null;
    }

    const { payment } = sale;
    const change = Number(payment?.change) || 0;

    return (
        <div className="mx-auto max-w-xl rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" aria-hidden="true" />
            </div>

            <h2 className="mt-4 text-xl font-bold text-slate-900">Venta registrada correctamente</h2>
            <p className="mt-1 text-sm text-slate-600">
                Ticket <span className="font-mono font-semibold text-slate-800">{sale.ticketNumber}</span>
            </p>

            <dl className="mt-6 space-y-2 rounded-xl bg-slate-50 p-4 text-left text-sm">
                <div className="flex justify-between gap-4">
                    <dt className="text-slate-600">Total cobrado</dt>
                    <dd className="font-semibold tabular-nums text-slate-900">{formatMXN(sale.total)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                    <dt className="text-slate-600">Método de pago</dt>
                    <dd className="font-medium text-slate-800">{getPaymentLabel(sale.paymentMethod)}</dd>
                </div>
                {payment?.cash > 0 && (
                    <div className="flex justify-between gap-4">
                        <dt className="text-slate-600">Efectivo aplicado</dt>
                        <dd className="tabular-nums text-slate-800">{formatMXN(payment.cash)}</dd>
                    </div>
                )}
                {payment?.card > 0 && (
                    <div className="flex justify-between gap-4">
                        <dt className="text-slate-600">Tarjeta aplicada</dt>
                        <dd className="tabular-nums text-slate-800">{formatMXN(payment.card)}</dd>
                    </div>
                )}
                {change > 0 && (
                    <div className="flex justify-between gap-4 border-t border-slate-200 pt-2">
                        <dt className="font-medium text-emerald-700">Cambio entregado</dt>
                        <dd className="font-bold tabular-nums text-emerald-700">{formatMXN(change)}</dd>
                    </div>
                )}
            </dl>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <button
                    type="button"
                    onClick={onNewSale}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                >
                    <Receipt className="h-4 w-4" aria-hidden="true" />
                    Nueva venta
                </button>
                <Link
                    to="/historial"
                    className="inline-flex flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                    Ver historial
                </Link>
            </div>
        </div>
    );
}
