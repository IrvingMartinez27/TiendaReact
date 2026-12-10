import { ScanLine, Search } from 'lucide-react';

export default function PosSearchBar() {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <label htmlFor="pos-search" className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                <ScanLine className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Escanear o buscar producto
            </label>
            <div className="relative">
                <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                />
                <input
                    id="pos-search"
                    autoFocus
                    type="text"
                    placeholder="Código de barras o nombre del producto"
                    autoComplete="off"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
            </div>
        </div>
    );
}