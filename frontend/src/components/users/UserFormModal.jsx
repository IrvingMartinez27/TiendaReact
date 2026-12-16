import { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, Save, UserPlus, X } from 'lucide-react';

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'cajero',
};

export default function UserFormModal({
  isOpen = false,
  mode = 'create',
  initialUser = null,
  isSelf = false,
  submitting = false,
  error = '',
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');

  const isEdit = mode === 'edit';

  useEffect(() => {
    if (!isOpen) return;

    if (isEdit && initialUser) {
      setForm({
        name: initialUser.name || '',
        email: initialUser.email || '',
        password: '',
        role: initialUser.role || 'cajero',
      });
    } else {
      setForm(EMPTY_FORM);
    }

    setShowPassword(false);
    setLocalError('');
  }, [isOpen, isEdit, initialUser]);

  if (!isOpen) return null;

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (localError) setLocalError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const cleanName = form.name.trim();
    const cleanEmail = form.email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setLocalError('El nombre debe tener al menos 2 caracteres.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLocalError('Ingresa un correo electrónico válido.');
      return;
    }

    if (!isEdit && form.password.length < 6) {
      setLocalError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (isEdit && form.password && form.password.length < 6) {
      setLocalError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    const payload = {
      name: cleanName,
      email: cleanEmail,
      role: form.role,
    };

    if (form.password) {
      payload.password = form.password;
    }

    await onSubmit(payload);
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              {isEdit ? <Save className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            </div>
            <div>
              <h3 id="user-modal-title" className="text-base font-bold text-slate-900">
                {isEdit ? 'Editar usuario' : 'Nuevo usuario'}
              </h3>
              <p className="text-xs text-slate-500">
                {isEdit
                  ? 'Actualiza los datos o restablece la contraseña de la cuenta'
                  : 'Crea una cuenta de administrador o cajero'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Cerrar modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{displayError}</span>
            </div>
          )}

          <div>
            <label htmlFor="user-name" className="block text-sm font-medium text-slate-700">
              Nombre completo
            </label>
            <input
              id="user-name"
              type="text"
              required
              value={form.name}
              onChange={handleChange('name')}
              disabled={submitting}
              placeholder="Ej. María López"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label htmlFor="user-email" className="block text-sm font-medium text-slate-700">
              Correo electrónico
            </label>
            <input
              id="user-email"
              type="email"
              required
              value={form.email}
              onChange={handleChange('email')}
              disabled={submitting}
              placeholder="maria@tienda.mx"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label htmlFor="user-password" className="block text-sm font-medium text-slate-700">
              {isEdit ? 'Nueva contraseña (opcional)' : 'Contraseña'}
            </label>
            <div className="relative mt-1.5">
              <input
                id="user-password"
                type={showPassword ? 'text' : 'password'}
                required={!isEdit}
                value={form.password}
                onChange={handleChange('password')}
                disabled={submitting}
                placeholder={isEdit ? 'Déjala vacía para conservar la actual' : 'Mínimo 6 caracteres'}
                className="w-full rounded-lg border border-slate-300 py-2 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={submitting}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="user-role" className="block text-sm font-medium text-slate-700">
              Rol
            </label>
            <select
              id="user-role"
              value={form.role}
              onChange={handleChange('role')}
              disabled={submitting || isSelf}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100 disabled:text-slate-500"
            >
              <option value="cajero">Cajero</option>
              <option value="admin">Administrador</option>
            </select>
            {isSelf && (
              <p className="mt-1 text-xs text-slate-500">
                No puedes cambiar tu propio rol de administrador.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <span>{isEdit ? 'Guardar cambios' : 'Crear usuario'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
