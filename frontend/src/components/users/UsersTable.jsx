import { Loader2, Pencil, Power, RotateCcw, ShieldCheck, UserCircle2 } from 'lucide-react';
import { ROLE_LABELS } from '../../config/navigation.js';

export default function UsersTable({
  users = [],
  currentUserId,
  loading = false,
  updatingId = null,
  onEdit,
  onToggleStatus,
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-12 text-sm font-medium text-slate-500 shadow-xs">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        <span>Cargando usuarios...</span>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-xs">
        <p className="text-sm font-semibold text-slate-800">No se encontraron usuarios</p>
        <p className="mt-1 text-xs text-slate-500">
          Ajusta los filtros de búsqueda o registra una cuenta con el botón Nuevo usuario.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="px-5 py-3.5">Nombre</th>
              <th scope="col" className="px-5 py-3.5">Correo</th>
              <th scope="col" className="px-5 py-3.5">Rol</th>
              <th scope="col" className="px-5 py-3.5">Estado</th>
              <th scope="col" className="px-5 py-3.5 text-right">Acciones</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 bg-white">
            {users.map((user) => {
              const isSelf = currentUserId && user.id === currentUserId;
              const isBusy = updatingId === user.id;
              const isAdmin = user.role === 'admin';

              return (
                <tr key={user.id} className="transition-colors hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-900">
                    <div className="flex items-center gap-2">
                      <span>{user.name}</span>
                      {isSelf && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          Tú
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{user.email}</td>

                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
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
                  </td>

                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        user.active
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          user.active ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                      <span>{user.active ? 'Activo' : 'Inactivo'}</span>
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onEdit(user)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Editar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleStatus(user)}
                        disabled={isBusy || (isSelf && user.active)}
                        title={
                          isSelf && user.active
                            ? 'No puedes desactivar tu propia cuenta'
                            : user.active
                              ? 'Desactivar cuenta'
                              : 'Reactivar cuenta'
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                          user.active
                            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : user.active ? (
                          <Power className="h-3.5 w-3.5" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5" />
                        )}
                        <span>{user.active ? 'Desactivar' : 'Reactivar'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
