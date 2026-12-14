import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, Save, X } from 'lucide-react';
import { WEEK_DAY_OPTIONS } from '../../services/provider.service.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const buildInitialForm = (provider) => ({
  name: provider?.name || '',
  phone: provider?.phone || '',
  email: provider?.email || '',
  presaleDays: Array.isArray(provider?.presaleDays) ? [...provider.presaleDays] : [],
  deliveryDays: Array.isArray(provider?.deliveryDays) ? [...provider.deliveryDays] : [],
});

export default function ProviderModal({
  open = false,
  provider = null,
  submitting = false,
  error = '',
  onSubmit,
  onClose,
}) {
  const [form, setForm] = useState(() => buildInitialForm(provider));
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(buildInitialForm(provider));
      setLocalError('');
    }
  }, [open, provider]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, submitting, onClose]);

  if (!open) {
    return null;
  }

  const toggleDay = (field, dayValue) => {
    setForm((prev) => {
      const exists = prev[field].includes(dayValue);
      const updated = exists
        ? prev[field].filter((item) => item !== dayValue)
        : [...prev[field], dayValue];
      return { ...prev, [field]: updated };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedName = form.name.trim();
    const trimmedPhone = form.phone.trim();
    const trimmedEmail = form.email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setLocalError('El nombre del proveedor debe tener al menos 2 caracteres.');
      return;
    }

    if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
      setLocalError('El formato del correo electrónico no es válido.');
      return;
    }

    setLocalError('');
    await onSubmit({
      name: trimmedName,
      phone: trimmedPhone,
      email: trimmedEmail,
      presaleDays: form.presaleDays,
      deliveryDays: form.deliveryDays,
    });
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="provider-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="provider-modal-title" className="text-lg font-semibold text-slate-900">
              {provider ? 'Editar proveedor' : 'Nuevo proveedor'}
            </h2>
            <p className="text-xs text-slate-500">
              Configura los datos de contacto y los días de preventa y reparto.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-60"
            aria-label="Cerrar modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5" noValidate>
          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{displayError}</span>
            </div>
          )}

          <div>
            <label htmlFor="provider-name" className="block text-sm font-medium text-slate-700">
              Nombre del proveedor <span className="text-rose-500">*</span>
            </label>
            <input
              id="provider-name"
              name="name"
              type="text"
              required
              maxLength={120}
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              disabled={submitting}
              placeholder="Ej. Coca-Cola FEMSA"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="provider-phone" className="block text-sm font-medium text-slate-700">
                Teléfono <span className="text-xs font-normal text-slate-400">(opcional)</span>
              </label>
              <input
                id="provider-phone"
                name="phone"
                type="tel"
                maxLength={30}
                value={form.phone}
                onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                disabled={submitting}
                placeholder="Ej. 55 1234 5678"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="provider-email" className="block text-sm font-medium text-slate-700">
                Correo electrónico{' '}
                <span className="text-xs font-normal text-slate-400">(opcional)</span>
              </label>
              <input
                id="provider-email"
                name="email"
                type="email"
                value={form.email}
                onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                disabled={submitting}
                placeholder="ventas@proveedor.mx"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              />
            </div>
          </div>

          <fieldset className="rounded-xl border border-slate-200 p-4">
            <legend className="px-1 text-sm font-semibold text-slate-800">
              Días de preventa
            </legend>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {WEEK_DAY_OPTIONS.map((day) => {
                const checked = form.presaleDays.includes(day.value);
                return (
                  <label
                    key={`presale-${day.value}`}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      checked
                        ? 'border-sky-300 bg-sky-50 text-sky-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={submitting}
                      onChange={() => toggleDay('presaleDays', day.value)}
                      className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    <span>{day.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="rounded-xl border border-slate-200 p-4">
            <legend className="px-1 text-sm font-semibold text-slate-800">
              Días de reparto
            </legend>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {WEEK_DAY_OPTIONS.map((day) => {
                const checked = form.deliveryDays.includes(day.value);
                return (
                  <label
                    key={`delivery-${day.value}`}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      checked
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={submitting}
                      onChange={() => toggleDay('deliveryDays', day.value)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{day.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>{provider ? 'Guardar cambios' : 'Registrar proveedor'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
