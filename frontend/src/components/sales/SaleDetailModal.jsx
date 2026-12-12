import { useEffect } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../../utils/formatters.js';
import { getPaymentLabel } from '../pos/posUtils.js';

export default function SaleDetailModal({ isOpen, sale, loading, error, onClose }) {
    useEffect(() => {
        if (!isOpen) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose?.();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    const change = Number(sale?.payment?.change) || 0;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="fixed inset-0 bg-slate-900/50"
                onClick={onClose}
                aria-hidden="true"
            />

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="sale-detail-title"
                className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
            >
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
                    <div>
                        <h2 id="sale-detail-title" className="text-base font-semibold text-slate-900">
                            Detalle del ticket
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                            {sale?.ticketNumber ? (
                                <span className="font-mono">{sale.ticketNumber}</span>
                            ) : (
                                'Consulta los productos y el desglose de pago.'
                            )}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar detalle del ticket"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    >
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>

                <div className="overflow-y-auto px-5 py-4">
                    {loading && (
                        <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-600">
                            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                            Cargando ticket...
                        </div>
                    )}

                    {!loading && error && (
                        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                            {error}
                        </div>
                    )}

                    {!loading && !error && sale && (
                        <div className="space-y-5">
                            <dl className="grid gap-3 text-sm sm:grid-cols-2">
                                <div>
                                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Fecha</dt>
                                    <dd className="mt-0.5 text-slate-800">{formatDateTime(sale.createdAt)}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Cajero</dt>
                                    <dd className="mt-0.5 text-slate-800">{sale.cashier?.name || 'No disponible'}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Método de pago</dt>
                                    <dd className="mt-0.5 text-slate-800">{getPaymentLabel(sale.paymentMethod)}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Total</dt>
                                    <dd className="mt-0.5 font-semibold tabular-nums text-slate-900">
                                        {formatCurrency(sale.total)}
                                    </dd>
                                </div>
                            </dl>

                            <div className="overflow-hidden rounded-xl border border-slate-200">
                                <table className="min-w-full divide-y divide-slate-200 text-sm">
                                    <thead className="bg-slate-50">
                                        <tr>
                                            <th scope="col" className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                                                Producto
                                            </th>
                                            <th scope="col" className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                                                Cant.
                                            </th>
                                            <th scope="col" className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                                                Precio
                                            </th>
                                            <th scope="col" className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                                                Subtotal
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {sale.items?.map((item, index) => (
                                            <tr key={`${item.productId}-${index}`}>
                                                <td className="px-3 py-2 text-slate-800">{item.name}</td>
                                                <td className="px-3 py-2 text-right tabular-nums text-slate-700">{item.quantity}</td>
                                                <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                                                    {formatCurrency(item.unitPrice)}
                                                </td>
                                                <td className="px-3 py-2 text-right font-medium tabular-nums text-slate-900">
                                                    {formatCurrency(item.subtotal)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="rounded-xl bg-slate-50 p-4 text-sm">
                                <div className="flex justify-between gap-4 py-0.5">
                                    <span className="text-slate-600">Efectivo aplicado</span>
                                    <span className="tabular-nums text-slate-800">{formatCurrency(sale.payment?.cash)}</span>
                                </div>
                                <div className="flex justify-between gap-4 py-0.5">
                                    <span className="text-slate-600">Tarjeta aplicada</span>
                                    <span className="tabular-nums text-slate-800">{formatCurrency(sale.payment?.card)}</span>
                                </div>
                                {sale.paymentMethod === 'efectivo' && (
                                    <>
                                        <div className="flex justify-between gap-4 py-0.5">
                                            <span className="text-slate-600">Monto recibido</span>
                                            <span className="tabular-nums text-slate-800">{formatCurrency(sale.payment?.received)}</span>
                                        </div>
                                        <div className="mt-1 flex justify-between gap-4 border-t border-slate-200 pt-2">
                                            <span className="font-medium text-emerald-700">Cambio</span>
                                            <span className="font-semibold tabular-nums text-emerald-700">{formatCurrency(change)}</span>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="border-t border-slate-100 px-5 py-3 text-right">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
}
