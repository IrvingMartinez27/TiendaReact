import { Trophy } from 'lucide-react';
import { formatMXN } from '../../utils/format.js';

export default function TopProductsList({ products = [] }) {
  return (
    <div>
      <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
        <Trophy className="h-4 w-4 text-amber-500" />
        <span>Top 3 más vendidos</span>
      </h4>

      {products.length === 0 ? (
        <p className="mt-2 rounded-lg border border-dashed border-slate-300 px-3 py-3 text-center text-xs text-slate-500">
          No hubo ventas en este turno.
        </p>
      ) : (
        <ol className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {products.map((item, index) => (
            <li key={item.product || item.name} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                {index + 1}
              </span>
              <span className="flex-1 font-medium text-slate-900">{item.name}</span>
              <span className="text-xs text-slate-500">{item.quantity} vendidos</span>
              <span className="w-24 text-right font-semibold text-slate-900">
                {formatMXN(item.revenue)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
