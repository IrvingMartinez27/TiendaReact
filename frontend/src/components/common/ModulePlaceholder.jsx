export default function ModulePlaceholder({ code, title, description, sprint }) {
  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
            {code}
          </span>
          {sprint && (
            <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              {sprint}
            </span>
          )}
        </div>

        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>

        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500">
          Vista base lista para integración. Reemplaza este componente en la rama{' '}
          <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-700">
            feature/...
          </code>{' '}
          correspondiente del sprint.
        </div>
      </div>
    </section>
  );
}
