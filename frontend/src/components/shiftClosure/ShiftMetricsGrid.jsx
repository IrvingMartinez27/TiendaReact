import { formatMXN } from '../../utils/format.js';

const METRICS = [
  { key: 'salesCount', label: 'Ventas realizadas', money: false },
  { key: 'productsSold', label: 'Productos vendidos', money: false },
  { key: 'cashTotal', label: 'Efectivo cobrado', money: true },
  { key: 'cardTotal', label: 'Tarjeta cobrada', money: true },
  { key: 'totalRevenue', label: 'Total de ingresos', money: true },
  { key: 'totalCost', label: 'Costo de productos', money: true },
  { key: 'grossProfit', label: 'Ganancia bruta', money: true },
  { key: 'netProfit', label: 'Ganancia neta', money: true, highlight: true },
];

export default function ShiftMetricsGrid({ summary }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {METRICS.map(({ key, label, money, highlight }) => (
        <div
          key={key}
          className={`rounded-xl border px-3 py-2.5 ${
            highlight ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <dt className="text-xs font-medium text-slate-500">{label}</dt>
          <dd
            className={`mt-0.5 text-base font-bold ${
              highlight ? 'text-emerald-700' : 'text-slate-900'
            }`}
          >
            {money ? formatMXN(summary?.[key]) : Number(summary?.[key] || 0)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
