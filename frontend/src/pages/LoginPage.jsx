import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Store } from 'lucide-react';
import LoginForm from '../components/auth/LoginForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { isAuthenticated, login, sessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  const destination = location.state?.from?.pathname || '/dashboard';

  useEffect(() => {
    if (lockoutSeconds <= 0) return undefined;

    const timer = setInterval(() => {
      setLockoutSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [lockoutSeconds]);

  if (isAuthenticated) {
    return <Navigate to={destination} replace />;
  }

  const handleLogin = async ({ email, password }) => {
    if (!email || !password) {
      setError('Ingresa tu correo electrónico y contraseña.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await login({ email, password });
      navigate(destination, { replace: true });
    } catch (err) {
      const status = err?.response?.status;
      const apiMessage =
        err?.response?.data?.error?.message ||
        'No se pudo conectar con el servidor. Verifica que el backend esté activo.';

      if (status === 429) {
        const retryHeader = Number(err?.response?.headers?.['retry-after']);
        setLockoutSeconds(Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : 60);
      }

      setError(apiMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">Tienda POS</h1>
          <p className="mt-1 text-sm text-slate-500">
            Inicia sesión con tu cuenta de administrador o cajero
          </p>
        </div>

        <LoginForm
          onSubmit={handleLogin}
          loading={loading}
          error={error}
          notice={sessionNotice}
          lockoutSeconds={lockoutSeconds}
        />

        <p className="mt-6 text-center text-xs text-slate-400">
          Acceso protegido con JWT y límite de 5 intentos fallidos.
        </p>
      </div>
    </div>
  );
}
