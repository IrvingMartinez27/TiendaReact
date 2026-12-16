import { useMemo, useState } from 'react';
import { formatCurrency, formatLongDay, formatShortDay } from '../../utils/formatters.js';

const CHART_HEIGHT_PX = 160;

export default function SalesLast7DaysChart({ days = [] }) {
  const [activeDate, setActiveDate] = useState(null);

  const maxTotal = useMemo(() => Math.max(0, ...days.map((day) => day.total)), [days]);
  const weekTotal = useMemo(() => days.reduce((sum, day) => sum + day.total, 0), [days]);
  const activeDay = days.find((day) => day.date === activeDate);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">Ventas de los últimos 7 días</h3>
        <p className="text-sm text-slate-600">
          Total: <span className="font-semibold text-slate-900 tabular-nums">{formatCurrency(weekTotal)}</span>
        </p>
      </div>

      <p className="mt-1 h-5 text-xs text-slate-600" aria-live="polite">
        {activeDay
          ? `${formatLongDay(activeDay.date)}: ${formatCurrency(activeDay.total)} · ${activeDay.transactions} transacción(es)`
          : 'Pasa el cursor sobre una barra para ver el detalle.'}
      </p>

      <div
        className="relative mt-3 border-b border-slate-300"
        style={{ height: CHART_HEIGHT_PX }}
        aria-hidden="true"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-slate-200" />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-slate-200" />

        <div className="absolute inset-0 flex items-end gap-0.5">
          {days.map((day) => {
            const heightPct = maxTotal > 0 ? (day.total / maxTotal) * 100 : 0;
            const isActive = day.date === activeDate;

            return (
              <div
                key={day.date}
                className="flex h-full flex-1 cursor-default items-end justify-center"
                onMouseEnter={() => setActiveDate(day.date)}
                onMouseLeave={() => setActiveDate(null)}
              >
                <div
                  className={`w-full max-w-10 rounded-t ${isActive ? 'bg-emerald-700' : 'bg-emerald-600'}`}
                  style={{ height: day.total > 0 ? `max(${heightPct}%, 2px)` : 0 }}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex gap-0.5" aria-hidden="true">
        {days.map((day) => (
          <span key={day.date} className="flex-1 text-center text-xs text-slate-500 capitalize">
            {formatShortDay(day.date)}
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>Ventas por día de los últimos 7 días</caption>
        <thead>
          <tr>
            <th scope="col">Día</th>
            <th scope="col">Ventas</th>
            <th scope="col">Transacciones</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <td>{formatLongDay(day.date)}</td>
              <td>{formatCurrency(day.total)}</td>
              <td>{day.transactions}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
