import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { formatNumber } from '../../utils/formatters.js';

export default function StockAlertsPanel({ alerts = [] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">Alertas de stock</h3>
        {alerts.length > 0 && (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            {alerts.length} producto(s)
          </span>
        )}
      </div>

      {alerts.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-slate-600">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          Todos los productos están por encima de su stock mínimo.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th scope="col" className="py-2 pr-4 font-medium">Producto</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Stock</th>
                <th scope="col" className="py-2 text-right font-medium">Mínimo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {alerts.map((product) => (
                <tr key={product.id}>
                  <td className="py-2 pr-4 text-slate-900">{product.name}</td>
                  <td className="py-2 pr-4 text-right font-semibold tabular-nums text-red-700">
                    {formatNumber(product.stock)} {product.unit}
                  </td>
                  <td className="py-2 text-right tabular-nums text-slate-600">
                    {formatNumber(product.minStock)} {product.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
