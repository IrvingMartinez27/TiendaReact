import { AlertCircle, Banknote, CheckCircle2, Coins, CreditCard, Loader2 } from 'lucide-react';
import { formatMXN } from './posUtils.js';

const METHODS = [
    { id: 'efectivo', label: 'Efectivo', icon: Banknote },
    { id: 'tarjeta', label: 'Tarjeta', icon: CreditCard },
    { id: 'mixto', label: 'Mixto', icon: Coins },
];

const inputClass =
    'w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm tabular-nums outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

export default function PosPaymentPanel({
    total,
    method,
    onMethodChange,
    received,
    onReceivedChange,
    cash,
    card,
    onCashChange,
    onCardChange,
    paymentState,
    submitting,
    error,
    disabled,
    onConfirm,
}) {
    const canConfirm = !disabled && paymentState.valid && !submitting;

    return (
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:sticky lg:top-4">
            <h2 className="text-sm font-semibold text-slate-800">Cobro</h2>

            <div className="mt-3 rounded-xl bg-emerald-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">Total a cobrar</p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-emerald-800">{formatMXN(total)}</p>
            </div>

            <div className="mt-4">
                <p className="mb-2 text-sm font-medium text-slate-700">Método de pago</p>
                <div className="grid grid-cols-3 gap-2">
                    {METHODS.map(({ id, label, icon: Icon }) => {
                        const active = id === method;

                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => onMethodChange(id)}
                                aria-pressed={active}
                                className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-medium transition ${active
                                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                        : 'border-slate-200 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50/50'
                                    }`}
                            >
                                <Icon className="h-4 w-4" aria-hidden="true" />
                                {label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {method === 'efectivo' && (
                <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between">
                        <label htmlFor="pos-received" className="text-sm font-medium text-slate-700">
                            Monto recibido
                        </label>
                        <button
                            type="button"
                            onClick={() => onReceivedChange(total.toFixed(2))}
                            disabled={disabled}
                            className="text-xs font-semibold text-emerald-700 hover:underline disabled:opacity-50"
                        >
                            Monto exacto
                        </button>
                    </div>
                    <input
                        id="pos-received"
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        value={received}
                        onChange={(event) => onReceivedChange(event.target.value)}
                        placeholder="0.00"
                        className={inputClass}
                    />

                    <p
                        className={`flex justify-between rounded-lg px-3 py-2 text-sm ${paymentState.valid ? 'bg-emerald-50' : 'bg-slate-50'
                            }`}
                    >
                        <span className="text-slate-600">Cambio</span>
                        <span
                            className={`font-semibold tabular-nums ${paymentState.valid ? 'text-emerald-700' : 'text-slate-500'
                                }`}
                        >
                            {formatMXN(paymentState.change)}
                        </span>
                    </p>

                    {!paymentState.valid && paymentState.message && (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-rose-700">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {paymentState.message}
                        </p>
                    )}
                </div>
            )}

            {method === 'tarjeta' && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-600">
                    Se cobrará el total con tarjeta. No es necesario capturar el monto recibido.
                </div>
            )}

            {method === 'mixto' && (
                <div className="mt-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label htmlFor="pos-mixed-cash" className="mb-1 block text-xs font-medium text-slate-600">
                                Efectivo
                            </label>
                            <input
                                id="pos-mixed-cash"
                                type="number"
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                value={cash}
                                onChange={(event) => onCashChange(event.target.value)}
                                placeholder="0.00"
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label htmlFor="pos-mixed-card" className="mb-1 block text-xs font-medium text-slate-600">
                                Tarjeta
                            </label>
                            <input
                                id="pos-mixed-card"
                                type="number"
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                value={card}
                                onChange={(event) => onCardChange(event.target.value)}
                                placeholder="0.00"
                                className={inputClass}
                            />
                        </div>
                    </div>

                    <p className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                        <span className="text-slate-600">Suma aplicada</span>
                        <span className="font-semibold tabular-nums text-slate-800">
                            {formatMXN((Number(cash) || 0) + (Number(card) || 0))}
                        </span>
                    </p>

                    {paymentState.valid ? (
                        <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            El pago cubre el total de la venta.
                        </p>
                    ) : (
                        paymentState.message && (
                            <p className="flex items-center gap-1.5 text-xs font-medium text-rose-700">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                {paymentState.message}
                            </p>
                        )
                    )}
                </div>
            )}

            {error && (
                <div
                    role="alert"
                    className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-800"
                >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                </div>
            )}

            <button
                type="button"
                onClick={onConfirm}
                disabled={!canConfirm}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
                {submitting ? (
                    <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Procesando cobro...
                    </>
                ) : (
                    <>Cobrar {formatMXN(total)}</>
                )}
            </button>

            <p className="mt-2 text-center text-[11px] text-slate-400">
                El inventario se descuenta al confirmar la venta.
            </p>
        </aside>
    );
}
