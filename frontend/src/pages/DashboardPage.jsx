import { Loader2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import AdminDashboard from '../components/dashboard/AdminDashboard.jsx';
import CashierDashboard from '../components/dashboard/CashierDashboard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchDashboardMetrics } from '../services/dashboard.service.js';
import { formatDateTime } from '../utils/formatters.js';

const getErrorMessage = (error) =>
  error?.response?.data?.error?.message ||
  'No fue posible cargar las métricas del Dashboard. Intenta nuevamente.';

export default function DashboardPage() {
  const { isAdmin } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadMetrics = async () => {
      setStatus('loading');
      try {
        const data = await fetchDashboardMetrics({ signal: controller.signal });
        setMetrics(data);
        setStatus('ready');
      } catch (error) {
        if (controller.signal.aborted) return;
        setErrorMessage(getErrorMessage(error));
        setStatus('error');
      }
    };

    loadMetrics();

    return () => controller.abort();
  }, [reloadKey]);

  const handleReload = useCallback(() => setReloadKey((key) => key + 1), []);

  return (
    <section className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {isAdmin ? 'Dashboard financiero' : 'Dashboard operativo'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {metrics?.generatedAt
              ? `Actualizado: ${formatDateTime(metrics.generatedAt)}`
              : 'Resumen de ventas e inventario de la tienda.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleReload}
          disabled={status === 'loading'}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${status === 'loading' ? 'animate-spin' : ''}`} aria-hidden="true" />
          Actualizar
        </button>
      </header>

      {status === 'loading' && !metrics && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          Cargando métricas...
        </div>
      )}

      {status === 'error' && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          {errorMessage}
        </div>
      )}

      {metrics &&
        status !== 'error' &&
        (metrics.role === 'admin' ? (
          <AdminDashboard metrics={metrics} />
        ) : (
          <CashierDashboard metrics={metrics} />
        ))}
    </section>
  );
}
