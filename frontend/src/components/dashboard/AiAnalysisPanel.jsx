import { AlertTriangle, Info, Loader2, Sparkles, Tag, Truck } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters.js';

const SECTIONS = [
  { key: 'alerts', title: 'Alertas', icon: AlertTriangle, heading: 'title', body: 'detail' },
  { key: 'providerSuggestions', title: 'Proveedores', icon: Truck, heading: 'provider', body: 'suggestion' },
  { key: 'promotions', title: 'Promociones sugeridas', icon: Tag, heading: 'title', body: 'detail' },
];

export default function AiAnalysisPanel({ isLoading, result }) {
  if (isLoading) {
    return (
      <div role="status" className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        Analizando tus ventas e inventario...
      </div>
    );
  }

  if (!result?.available) {
    return (
      <div role="alert" className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <Info className="h-5 w-5 shrink-0" aria-hidden="true" />
        {result?.message}
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          Análisis con IA
        </h3>
        <p className="text-xs text-slate-500">
          {formatDateTime(result.generatedAt)} · Sugerencias generadas por IA: revísalas antes de actuar.
        </p>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-3">
        {SECTIONS.map(({ key, title, icon: Icon, heading, body }) => {
          const items = result.analysis?.[key] || [];

          return (
            <div key={key}>
              <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                {title}
              </h4>
              {items.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">Sin sugerencias por ahora.</p>
              ) : (
                <ul className="mt-2 space-y-3">
                  {items.map((item, index) => (
                    <li key={`${key}-${index}`} className="rounded-xl bg-slate-50 p-3 text-sm">
                      <p className="font-medium text-slate-900">{item[heading]}</p>
                      <p className="mt-1 text-slate-600">{item[body]}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
