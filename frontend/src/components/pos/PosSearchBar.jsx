import { Loader2, ScanLine, Search } from 'lucide-react';

export default function PosSearchBar({ value, onChange, onSubmit, loading = false }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <label htmlFor="pos-search" className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
                <ScanLine className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Escanear o buscar producto
            </label>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    onSubmit?.();
                }}
            >
                <div className="relative">
                    <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                    />
                    <input
                        id="pos-search"
                        autoFocus
                        autoComplete="off"
                        type="text"
                        value={value}
                        onChange={(event) => onChange(event.target.value)}
                        placeholder="Código de barras o nombre del producto"
                        className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-24 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-xs text-slate-400">
                        {loading ? (
                            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" aria-hidden="true" />
                        ) : (
                            <>
                                <span className="hidden sm:inline">Enter para agregar</span>
                                <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px]">
                                    ↵
                                </kbd>
                            </>
                        )}
                    </span>
                </div>
            </form>
        </div>
    );
}
