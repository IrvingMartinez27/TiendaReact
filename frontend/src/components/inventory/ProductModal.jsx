import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Calculator, Loader2, Save, X } from 'lucide-react';
import {
  PRODUCT_UNIT_OPTIONS,
  PROFIT_TYPE_OPTIONS,
  calculateSalePricePreview,
  roundMoney,
} from '../../services/product.service.js';
import { formatCurrency } from '../../utils/formatters.js';

const buildInitialForm = (product, categories, providers) => ({
  barcode: product?.barcode || '',
  name: product?.name || '',
  category: product?.categoryId || product?.category?.id || categories[0]?.id || '',
  provider: product?.providerId || product?.provider?.id || providers[0]?.id || '',
  cost: product?.cost !== undefined ? String(product.cost) : '',
  profitType: product?.profitType || 'porcentaje',
  profitValue: product?.profitValue !== undefined ? String(product.profitValue) : '',
  stock: product?.stock !== undefined ? String(product.stock) : '0',
  minStock: product?.minStock !== undefined ? String(product.minStock) : '0',
  unit: product?.unit || 'pieza',
  active: product ? product.active !== false : true,
});

export default function ProductModal({
  open = false,
  product = null,
  categories = [],
  providers = [],
  submitting = false,
  error = '',
  onSubmit,
  onClose,
}) {
  const [form, setForm] = useState(() => buildInitialForm(product, categories, providers));
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(buildInitialForm(product, categories, providers));
      setLocalError('');
    }
  }, [open, product, categories, providers]);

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

  const previewSalePrice = useMemo(() => {
    if (form.cost === '' || form.profitValue === '') {
      return null;
    }
    return calculateSalePricePreview(form.cost, form.profitType, form.profitValue);
  }, [form.cost, form.profitType, form.profitValue]);

  const previewProfitAmount = useMemo(() => {
    if (previewSalePrice === null || form.cost === '') return null;
    const costNum = Number(form.cost);
    if (!Number.isFinite(costNum) || costNum < 0) return null;
    return roundMoney(previewSalePrice - costNum);
  }, [previewSalePrice, form.cost]);

  if (!open) {
    return null;
  }

  const missingCatalogs = categories.length === 0 || providers.length === 0;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (localError) setLocalError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedName = form.name.trim();
    const costNum = Number(form.cost);
    const profitNum = Number(form.profitValue);
    const stockNum = form.stock === '' ? 0 : Number(form.stock);
    const minStockNum = form.minStock === '' ? 0 : Number(form.minStock);

    if (trimmedName.length < 2) {
      setLocalError('El nombre del producto debe tener al menos 2 caracteres.');
      return;
    }

    if (!form.category) {
      setLocalError('Selecciona una categoría para el producto.');
      return;
    }

    if (!form.provider) {
      setLocalError('Selecciona un proveedor para el producto.');
      return;
    }

    if (form.cost === '' || !Number.isFinite(costNum) || costNum < 0) {
      setLocalError('Ingresa un costo de proveedor válido (mayor o igual a $0.00).');
      return;
    }

    if (form.profitValue === '' || !Number.isFinite(profitNum) || profitNum < 0) {
      setLocalError('Ingresa un valor de ganancia válido (mayor o igual a 0).');
      return;
    }

    if (!Number.isFinite(stockNum) || stockNum < 0) {
      setLocalError('El stock actual no puede ser negativo.');
      return;
    }

    if (!Number.isFinite(minStockNum) || minStockNum < 0) {
      setLocalError('El stock mínimo no puede ser negativo.');
      return;
    }

    setLocalError('');
    await onSubmit({
      barcode: form.barcode.trim(),
      name: trimmedName,
      category: form.category,
      provider: form.provider,
      cost: costNum,
      profitType: form.profitType,
      profitValue: profitNum,
      stock: stockNum,
      minStock: minStockNum,
      unit: form.unit,
      active: form.active,
    });
  };

  const displayError = localError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="product-modal-title" className="text-lg font-semibold text-slate-900">
              {product ? 'Editar producto' : 'Nuevo producto'}
            </h2>
            <p className="text-xs text-slate-500">
              El precio de venta se calcula automáticamente y se redondea a dos decimales.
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
          {missingCatalogs && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Para registrar productos necesitas tener al menos una categoría y un proveedor registrados en sus respectivos módulos.
              </span>
            </div>
          )}

          {displayError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{displayError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="product-barcode" className="block text-sm font-medium text-slate-700">
                Código de barras{' '}
                <span className="text-xs font-normal text-slate-400">(opcional)</span>
              </label>
              <input
                id="product-barcode"
                name="barcode"
                type="text"
                maxLength={64}
                value={form.barcode}
                onChange={(e) => updateField('barcode', e.target.value)}
                disabled={submitting}
                placeholder="Ej. 7501055300075"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="product-name" className="block text-sm font-medium text-slate-700">
                Nombre del producto <span className="text-rose-500">*</span>
              </label>
              <input
                id="product-name"
                name="name"
                type="text"
                required
                maxLength={150}
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                disabled={submitting}
                placeholder="Ej. Coca-Cola 600ml"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="product-category"
                className="block text-sm font-medium text-slate-700"
              >
                Categoría <span className="text-rose-500">*</span>
              </label>
              <select
                id="product-category"
                name="category"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                disabled={submitting || categories.length === 0}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              >
                <option value="">Selecciona una categoría</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="product-provider"
                className="block text-sm font-medium text-slate-700"
              >
                Proveedor <span className="text-rose-500">*</span>
              </label>
              <select
                id="product-provider"
                name="provider"
                value={form.provider}
                onChange={(e) => updateField('provider', e.target.value)}
                disabled={submitting || providers.length === 0}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              >
                <option value="">Selecciona un proveedor</option>
                {providers.map((prov) => (
                  <option key={prov.id} value={prov.id}>
                    {prov.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="product-cost" className="block text-sm font-medium text-slate-700">
                Costo de proveedor (MXN) <span className="text-rose-500">*</span>
              </label>
              <input
                id="product-cost"
                name="cost"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.cost}
                onChange={(e) => updateField('cost', e.target.value)}
                disabled={submitting}
                placeholder="0.00"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="product-profit-type"
                className="block text-sm font-medium text-slate-700"
              >
                Tipo de ganancia <span className="text-rose-500">*</span>
              </label>
              <select
                id="product-profit-type"
                name="profitType"
                value={form.profitType}
                onChange={(e) => updateField('profitType', e.target.value)}
                disabled={submitting}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              >
                {PROFIT_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="product-profit-value"
                className="block text-sm font-medium text-slate-700"
              >
                Valor de ganancia{' '}
                {form.profitType === 'porcentaje' ? '(%)' : '(MXN)'}{' '}
                <span className="text-rose-500">*</span>
              </label>
              <input
                id="product-profit-value"
                name="profitValue"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.profitValue}
                onChange={(e) => updateField('profitValue', e.target.value)}
                disabled={submitting}
                placeholder={form.profitType === 'porcentaje' ? '25' : '5.00'}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-emerald-900">
              <Calculator className="h-4 w-4 text-emerald-600" />
              <span className="text-sm font-medium">Precio de venta calculado</span>
            </div>
            <div className="text-left sm:text-right">
              <p className="font-mono text-xl font-bold text-emerald-700">
                {previewSalePrice !== null ? formatCurrency(previewSalePrice) : '—'}
              </p>
              {previewProfitAmount !== null && (
                <p className="text-xs text-emerald-800/80">
                  Ganancia estimada por unidad: {formatCurrency(previewProfitAmount)}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="product-stock" className="block text-sm font-medium text-slate-700">
                Stock actual <span className="text-rose-500">*</span>
              </label>
              <input
                id="product-stock"
                name="stock"
                type="number"
                min="0"
                step="any"
                required
                value={form.stock}
                onChange={(e) => updateField('stock', e.target.value)}
                disabled={submitting}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="product-min-stock"
                className="block text-sm font-medium text-slate-700"
              >
                Stock mínimo <span className="text-rose-500">*</span>
              </label>
              <input
                id="product-min-stock"
                name="minStock"
                type="number"
                min="0"
                step="any"
                required
                value={form.minStock}
                onChange={(e) => updateField('minStock', e.target.value)}
                disabled={submitting}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="product-unit" className="block text-sm font-medium text-slate-700">
                Unidad <span className="text-rose-500">*</span>
              </label>
              <select
                id="product-unit"
                name="unit"
                value={form.unit}
                onChange={(e) => updateField('unit', e.target.value)}
                disabled={submitting}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100"
              >
                {PRODUCT_UNIT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {product && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.active}
                disabled={submitting}
                onChange={(e) => updateField('active', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Producto activo disponible para venta en POS</span>
            </label>
          )}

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
              disabled={submitting || missingCatalogs}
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
                  <span>{product ? 'Guardar cambios' : 'Registrar producto'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
