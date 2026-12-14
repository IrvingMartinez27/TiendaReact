import { useState } from 'react';
import { Loader2, Mail, Pencil, Phone, Trash2, Truck } from 'lucide-react';
import { formatWeekDayShort } from '../../services/provider.service.js';

function DayBadges({ days = [], variant = 'emerald' }) {
  if (!days || days.length === 0) {
    return <span className="text-xs text-slate-400">Sin días</span>;
  }

  const badgeClass =
    variant === 'emerald'
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
      : 'bg-sky-50 text-sky-700 ring-sky-200';

  return (
    <div className="flex flex-wrap gap-1">
      {days.map((day) => (
        <span
          key={day}
          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeClass}`}
        >
          {formatWeekDayShort(day)}
        </span>
      ))}
    </div>
  );
}

export default function ProviderTable({
  providers = [],
  loading = false,
  deletingId = null,
  onEdit,
  onDelete,
}) {
  const [confirmingId, setConfirmingId] = useState(null);

  const handleConfirmDelete = async (provider) => {
    await onDelete(provider);
    setConfirmingId(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        <span>Cargando proveedores...</span>
      </div>
    );
  }

  if (providers.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <Truck className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-3 text-sm font-medium text-slate-700">
          No hay proveedores registrados
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Registra tus proveedores con sus días de preventa y reparto usando el botón &ldquo;Nuevo proveedor&rdquo;.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-5 py-3.5">
                Nombre
              </th>
              <th scope="col" className="px-5 py-3.5">
                Teléfono
              </th>
              <th scope="col" className="px-5 py-3.5">
                Preventa
              </th>
              <th scope="col" className="px-5 py-3.5">
                Reparto
              </th>
              <th scope="col" className="px-5 py-3.5 text-right">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {providers.map((provider) => {
              const isDeleting = deletingId === provider.id;
              const isConfirming = confirmingId === provider.id;

              return (
                <tr key={provider.id} className="transition-colors hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-slate-900">{provider.name}</div>
                    {provider.email && (
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <Mail className="h-3 w-3 shrink-0" />
                        <span>{provider.email}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">
                    {provider.phone ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {provider.phone}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Sin teléfono</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <DayBadges days={provider.presaleDays} variant="sky" />
                  </td>
                  <td className="px-5 py-3.5">
                    <DayBadges days={provider.deliveryDays} variant="emerald" />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {isConfirming ? (
                      <div className="inline-flex items-center gap-2">
                        <span className="text-xs text-slate-600">¿Eliminar?</span>
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(provider)}
                          disabled={isDeleting}
                          className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                        >
                          {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          <span>Sí, eliminar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(null)}
                          disabled={isDeleting}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(provider)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(provider.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:border-rose-300 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    )}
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
