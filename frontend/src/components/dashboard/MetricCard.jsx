export default function MetricCard({ label, value, hint, icon: Icon, tone = 'default' }) {
  const valueClass = tone === 'negative' ? 'text-red-700' : 'text-slate-900';

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        {Icon && <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />}
      </div>
      <p className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${valueClass}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </article>
  );
}
