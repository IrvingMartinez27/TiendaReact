import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
} from 'lucide-react';
import SaleDetailModal from '../components/sales/SaleDetailModal.jsx';
import SalesTable from '../components/sales/SalesTable.jsx';
import { extractApiError } from '../components/pos/posUtils.js';
import { fetchSaleById, fetchSales } from '../services/sales.service.js';

const PAGE_SIZE = 10;

export default function HistorialPage() {
  const navigate = useNavigate();

  const [sales, setSales] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailSale, setDetailSale] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const detailRequestRef = useRef(0);

  const loadSales = useCallback(async (pageToLoad, { signal } = {}) => {
    setLoading(true);
    setPageError('');

    try {
      const data = await fetchSales({ page: pageToLoad, limit: PAGE_SIZE, signal });
      if (signal?.aborted) return;

      setSales(data.sales ?? []);
      setPagination(
        data.pagination ?? { page: pageToLoad, limit: PAGE_SIZE, total: 0, totalPages: 1 }
      );
    } catch (error) {
      if (signal?.aborted) return;
      setPageError(extractApiError(error, 'No se pudo cargar el historial de ventas.'));
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadSales(page, { signal: controller.signal });
    return () => controller.abort();
  }, [page, reloadKey, loadSales]);

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > pagination.totalPages || nextPage === page) return;
    setPage(nextPage);
  };

  const handleViewDetail = async (sale) => {
    const requestId = detailRequestRef.current + 1;
    detailRequestRef.current = requestId;

    setDetailOpen(true);
    setDetailSale(null);
    setDetailError('');
    setDetailLoading(true);

    try {
      const data = await fetchSaleById(sale.id);
      if (detailRequestRef.current !== requestId) return;
      setDetailSale(data);
    } catch (error) {
      if (detailRequestRef.current !== requestId) return;
      setDetailError(extractApiError(error, 'No se pudo cargar el detalle del ticket.'));
    } finally {
      if (detailRequestRef.current === requestId) {
        setDetailLoading(false);
      }
    }
  };

  const handleCloseDetail = () => {
    detailRequestRef.current += 1;
    setDetailOpen(false);
    setDetailSale(null);
    setDetailError('');
    setDetailLoading(false);
  };

  return (
    <section className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
              RF-5
            </span>
            <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              {pagination.total} {pagination.total === 1 ? 'venta registrada' : 'ventas registradas'}
            </span>
          </div>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">Historial de ventas</h2>
          <p className="mt-1 text-sm text-slate-600">
            Consulta los tickets registrados con fecha, cajero, método de pago y total.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => navigate('/pos')}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nueva venta
          </button>
        </div>
      </header>

      {pageError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {pageError}
          </span>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="text-xs font-semibold underline hover:no-underline"
          >
            Reintentar
          </button>
        </div>
      )}

      <SalesTable sales={sales} loading={loading} onViewDetail={handleViewDetail} />

      {pagination.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-xs">
          <span>
            Página <strong>{pagination.page}</strong> de <strong>{pagination.totalPages}</strong> ·{' '}
            {pagination.total} ventas
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1 || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Anterior
            </button>
            <button
              type="button"
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= pagination.totalPages || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Siguiente
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <SaleDetailModal
        isOpen={detailOpen}
        sale={detailSale}
        loading={detailLoading}
        error={detailError}
        onClose={handleCloseDetail}
      />
    </section>
  );
}
