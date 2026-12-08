import { Banknote, Coins, CreditCard } from 'lucide-react';
import { formatMXN } from './posUtils.js';

const METHODS = [
    { id: 'efectivo', label: 'Efectivo', icon: Banknote },
    { id: 'tarjeta', label: 'Tarjeta', icon: CreditCard },
    { id: 'mixto', label: 'Mixto', icon: Coins },
];

export default function PosPaymentPanel({ total }) {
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
                    {METHODS.map(({ id, label, icon: Icon }) => (
                        <div
                            key={id}
                            className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-medium ${id === 'efectivo'
                                    ? 'border-emerald-600 bg-emerald-600 text-white'
                                    : 'border-slate-200 text-slate-600'
                                }`}
                        >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                            {label}
                        </div>
                    ))}
                </div>
            </div>

            <div className="mt-4 space-y-2">
                <p className="text-sm font-medium text-slate-700">Monto recibido</p>
                <div className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-400">0.00</div>
                <p className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    <span className="text-slate-600">Cambio</span>
                    <span className="font-semibold tabular-nums text-slate-800">{formatMXN(0)}</span>
                </p>
            </div>

            <button
                type="button"
                disabled
                className="mt-4 w-full cursor-not-allowed rounded-xl bg-slate-200 py-3 text-sm font-semibold text-slate-400"
            >
                Cobrar
            </button>
        </aside>
    );
}