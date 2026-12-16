import { Activity, Menu, ShieldCheck, UserCircle2 } from 'lucide-react';
import { ROLE_LABELS } from '../../config/navigation.js';

const BADGE_STYLES = {
  loading: 'bg-slate-100 text-slate-600 border-slate-200',
  online: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  degraded: 'bg-amber-50 text-amber-700 border-amber-200',
  offline: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function Topbar({ user, apiStatus, onOpenMenu }) {
  const isAdmin = user?.role === 'admin';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Abrir menú de navegación"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-sm font-semibold text-slate-800 sm:text-base">
          Sistema de Gestión y Punto de Venta
        </h1>
      </div>

      <div className="flex items-center gap-2.5">
        {user && (
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              isAdmin
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                : 'border-sky-200 bg-sky-50 text-sky-700'
            }`}
          >
            {isAdmin ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <UserCircle2 className="h-3.5 w-3.5" />
            )}
            <span>{ROLE_LABELS[user.role] || user.role}</span>
          </span>
        )}

        {/* El estado técnico de la API y la base de datos solo se muestra al administrador. */}
        {isAdmin && (
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              BADGE_STYLES[apiStatus.state] || BADGE_STYLES.loading
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span className="hidden xs:inline sm:inline">{apiStatus.label}</span>
          </div>
        )}
      </div>
    </header>
  );
}
