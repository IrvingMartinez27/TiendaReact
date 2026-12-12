import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { formatMXN, getCartCount } from './posUtils.js';

export default function PosCartList({ items, onIncrease, onDecrease, onRemove }) {
    const units = getCartCount(items);

    return (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <h2 className="text-sm font-semibold text-slate-800">Productos agregados</h2>
                <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    {items.length} {items.length === 1 ? 'producto' : 'productos'} · {units} u.
                </span>
            </div>

            {items.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
                    <ShoppingCart className="h-8 w-8 text-slate-300" aria-hidden="true" />
                    <p className="text-sm font-medium text-slate-600">El carrito está vacío</p>
                    <p className="max-w-xs text-xs text-slate-500">
                        Escanea un código de barras o busca el producto por nombre para comenzar la venta.
                    </p>
                </div>
            ) : (
                <ul className="divide-y divide-slate-100">
                    {items.map((item) => {
                        const atMin = item.quantity <= 1;
                        const atMax = item.quantity >= item.stock;

                        return (
                            <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-slate-800">{item.name}</p>
                                    <p className="text-xs text-slate-500">
                                        {formatMXN(item.price)} / {item.unit}
                                        {item.barcode ? ` · ${item.barcode}` : ''}
                                    </p>
                                </div>

                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => onDecrease(item.id)}
                                        disabled={atMin}
                                        aria-label={`Quitar una unidad de ${item.name}`}
                                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <Minus className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                    <span className="w-8 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                                    <button
                                        type="button"
                                        onClick={() => onIncrease(item.id)}
                                        disabled={atMax}
                                        aria-label={`Agregar una unidad de ${item.name}`}
                                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <Plus className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </div>

                                <p className="w-24 text-right text-sm font-semibold tabular-nums text-slate-800">
                                    {formatMXN(item.price * item.quantity)}
                                </p>

                                <button
                                    type="button"
                                    onClick={() => onRemove(item.id)}
                                    aria-label={`Eliminar ${item.name} del carrito`}
                                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
