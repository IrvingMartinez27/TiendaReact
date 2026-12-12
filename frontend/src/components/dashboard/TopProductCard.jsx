import { Star } from 'lucide-react';
import { formatCurrency, formatNumber } from '../../utils/formatters.js';

export default function TopProductCard({ product }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">Producto estrella del mes</h3>
        <Star className="h-4 w-4 text-slate-400" aria-hidden="true" />
      </div>

      {product ? (
        <>
          <p className="mt-3 text-xl font-bold text-slate-900">{product.name}</p>
          <p className="mt-1 text-sm text-slate-600">
            <span className="font-semibold tabular-nums text-slate-900">{formatNumber(product.quantity)}</span>{' '}
            unidades vendidas ·{' '}
            <span className="font-semibold tabular-nums text-slate-900">{formatCurrency(product.revenue)}</span>
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-slate-600">Aún no hay ventas registradas este mes.</p>
      )}
    </section>
  );
}
