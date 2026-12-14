import { useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  Loader2,
  Package,
  Pencil,
  Power,
  Trash2,
} from 'lucide-react';
import { formatUnitLabel } from '../../services/product.service.js';
import { formatCurrency, formatNumber } from '../../utils/formatters.js';

export default function ProductTable({
  products = [],
  loading = false,
  busyId = null,
  onEdit,
  onToggleStatus,
  onDelete,
}) {
  const [confirmingId, setConfirmingId] = useState(null);

  const handleConfirmDelete = async (product) => {
    await onDelete(product);
    setConfirmingId(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        <span>Cargando catálogo de inventario...</span>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <Package className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-3 text-sm font-medium text-slate-700">
          No se encontraron productos
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Registra tu primer producto con el botón &ldquo;Nuevo producto&rdquo; o ajusta los filtros de búsqueda.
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
              <th scope="col" className="px-4 py-3.5">
                Código
              </th>
              <th scope="col" className="px-4 py-3.5">
                Nombre
              </th>
              <th scope="col" className="px-4 py-3.5">
                Categoría
              </th>
              <th scope="col" className="px-4 py-3.5">
                Proveedor
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Costo
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Precio de venta
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Stock
              </th>
              <th scope="col" className="px-4 py-3.5">
                Estado
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {products.map((product) => {
              const isBusy = busyId === product.id;
              const isConfirming = confirmingId === product.id;
              const isOutOfStock = product.stock <= 0;
              const isLowStock = !isOutOfStock && product.stock <= product.minStock;
              const profitBadge =
                product.profitType === 'porcentaje'
                  ? `+${formatNumber(product.profitValue)}%`
                  : `+${formatCurrency(product.profitValue)}`;

              return (
                <tr key={product.id} className="transition-colors hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3.5">
                    {product.barcode ? (
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-700">
                        <Barcode className="h-3.5 w-3.5 text-slate-400" />
                        {product.barcode}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Sin código</span>
                    )}
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="font-medium text-slate-900">{product.name}</div>
                    <div className="text-xs text-slate-500">
                      Unidad: {formatUnitLabel(product.unit)}
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                    {product.category?.name || '—'}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                    {product.provider?.name || '—'}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-slate-700">
                    {formatCurrency(product.cost)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <div className="font-mono font-semibold text-emerald-700">
                      {formatCurrency(product.salePrice)}
                    </div>
                    <div className="text-xs text-slate-500">{profitBadge}</div>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <div
                      className={`inline-flex items-center gap-1 font-medium ${
                        isOutOfStock
                          ? 'text-rose-700'
                          : isLowStock
                            ? 'text-amber-700'
                            : 'text-slate-900'
                      }`}
                    >
                      {(isOutOfStock || isLowStock) && (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{formatNumber(product.stock)}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      Mín: {formatNumber(product.minStock)}
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                        product.active
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                          : 'bg-slate-100 text-slate-600 ring-slate-200'
                      }`}
                    >
                      {product.active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    {isConfirming ? (
                      <div className="inline-flex items-center gap-1.5">
                        <span className="text-xs text-slate-600">¿Eliminar?</span>
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(product)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                        >
                          {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          <span>Sí</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(null)}
                          disabled={isBusy}
                          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(product)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-60"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleStatus(product)}
                          disabled={isBusy}
                          title={product.active ? 'Desactivar producto' : 'Activar producto'}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Power className="h-3.5 w-3.5" />
                          )}
                          <span>{product.active ? 'Desactivar' : 'Activar'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(product.id)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:border-rose-300 hover:bg-rose-50 disabled:opacity-60"
                          aria-label={`Eliminar ${product.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
