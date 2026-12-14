import { AlertCircle, Loader2, PackageSearch, Plus } from 'lucide-react';
import { formatMXN } from './posUtils.js';

export default function PosSearchResults({ query, products, loading, error, onSelect }) {
    if (!query.trim()) {
        return null;
    }

    return (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <h2 className="text-sm font-semibold text-slate-800">Resultados de búsqueda</h2>
                {!loading && !error && (
                    <span className="text-xs text-slate-500">
                        {products.length} {products.length === 1 ? 'producto' : 'productos'}
                    </span>
                )}
            </div>

            {loading && (
                <div className="flex items-center gap-2 px-4 py-6 text-sm text-slate-600">
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-600" aria-hidden="true" />
                    Buscando productos...
                </div>
            )}

            {!loading && error && (
                <div role="alert" className="flex items-center gap-2 px-4 py-5 text-sm text-rose-700">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {error}
                </div>
            )}

            {!loading && !error && products.length === 0 && (
                <div className="flex items-center gap-3 px-4 py-6 text-sm text-slate-600">
                    <PackageSearch className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
                    No se encontraron productos activos para “{query.trim()}”.
                </div>
            )}

            {!loading && !error && products.length > 0 && (
                <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {products.map((product) => {
                        const agotado = Number(product.stock) <= 0;

                        return (
                            <li key={product.id}>
                                <button
                                    type="button"
                                    onClick={() => onSelect(product)}
                                    disabled={agotado}
                                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-emerald-50/60 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:bg-transparent"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-slate-800">{product.name}</p>
                                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                                            {product.barcode && <span className="font-mono">{product.barcode}</span>}
                                            <span>
                                                Stock: {product.stock} {product.unit}
                                            </span>
                                        </p>
                                    </div>

                                    <span className="text-sm font-semibold tabular-nums text-slate-800">
                                        {formatMXN(product.salePrice)}
                                    </span>

                                    <span
                                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold ${agotado
                                                ? 'bg-slate-100 text-slate-500'
                                                : 'bg-emerald-600 text-white'
                                            }`}
                                    >
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        {agotado ? 'Agotado' : 'Agregar'}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
