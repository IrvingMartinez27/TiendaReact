import { Minus, Plus, Trash2 } from 'lucide-react';
import { formatMXN } from './posUtils.js';

export default function PosCartList({ items }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <h2 className="text-sm font-semibold text-slate-800">Productos agregados</h2>
                <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    {items.length} productos
                </span>
            </div>

            <ul className="divide-y divide-slate-100">
                {items.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-800">{item.name}</p>
                            <p className="text-xs text-slate-500">{formatMXN(item.price)} c/u</p>
                        </div>

                        <div className="flex items-center gap-1">
                            <span className="rounded-lg border border-slate-200 p-1.5 text-slate-600">
                                <Minus className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="w-8 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                            <span className="rounded-lg border border-slate-200 p-1.5 text-slate-600">
                                <Plus className="h-4 w-4" aria-hidden="true" />
                            </span>
                        </div>

                        <p className="w-24 text-right text-sm font-semibold tabular-nums text-slate-800">
                            {formatMXN(item.price * item.quantity)}
                        </p>

                        <span className="rounded-lg p-1.5 text-slate-400">
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}