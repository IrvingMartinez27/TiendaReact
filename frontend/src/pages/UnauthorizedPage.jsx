import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldOff } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
        <ShieldOff className="h-6 w-6" />
      </div>
      <span className="mt-4 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
        HTTP 403 • Acceso restringido
      </span>
      <h2 className="mt-3 text-xl font-bold text-slate-900">
        No tienes permisos para ver esta sección
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        Esta vista es exclusiva para el rol de <strong>Administrador</strong>. Si necesitas acceso,
        solicítalo al dueño de la tienda.
      </p>
      <Link
        to="/dashboard"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Volver a mi Dashboard</span>
      </Link>
    </section>
  );
}
