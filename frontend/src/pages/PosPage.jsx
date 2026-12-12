import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ShoppingCart } from 'lucide-react';
import PosCartList from '../components/pos/PosCartList.jsx';
import PosPaymentPanel from '../components/pos/PosPaymentPanel.jsx';
import PosSaleSuccess from '../components/pos/PosSaleSuccess.jsx';
import PosSearchBar from '../components/pos/PosSearchBar.jsx';
import PosSearchResults from '../components/pos/PosSearchResults.jsx';
import {
  addProductToCart,
  changeCartQuantity,
  extractApiError,
  getCartTotal,
  getPaymentState,
  removeProductFromCart,
} from '../components/pos/posUtils.js';
import { createSale, searchPosProducts } from '../services/sales.service.js';

const EMPTY_PAYMENT = { received: '', cash: '', card: '' };

export default function PosPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [cart, setCart] = useState([]);
  const [cartError, setCartError] = useState('');

  const [method, setMethod] = useState('efectivo');
  const [paymentFields, setPaymentFields] = useState(EMPTY_PAYMENT);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [lastSale, setLastSale] = useState(null);

  const total = useMemo(() => getCartTotal(cart), [cart]);
  const paymentState = useMemo(
    () =>
      getPaymentState({
        method,
        total,
        received: paymentFields.received,
        cash: paymentFields.cash,
        card: paymentFields.card,
      }),
    [method, total, paymentFields]
  );

  // Búsqueda con debounce; una consulta vacía deja la lista en [] (RF-3).
  useEffect(() => {
    const term = query.trim();

    if (!term) {
      setResults([]);
      setSearching(false);
      setSearchError('');
      return undefined;
    }

    const controller = new AbortController();
    setSearching(true);
    setSearchError('');

    const timer = setTimeout(async () => {
      try {
        const products = await searchPosProducts(term, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setResults(products);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setResults([]);
        setSearchError(
          extractApiError(error, 'No se pudo buscar productos. Verifica tu conexión e intenta de nuevo.')
        );
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const focusSearch = () => {
    const input = document.getElementById('pos-search');
    input?.focus();
  };

  const addProduct = (product) => {
    const result = addProductToCart(cart, product);
    setCart(result.items);

    if (result.error) {
      setCartError(result.error);
      return;
    }

    setCartError('');
    setServerError('');
    setQuery('');
    setResults([]);
    focusSearch();
  };

  // Enter/scáner: si todavía no llegó el debounce, consulta al instante y agrega
  // la primera coincidencia (el backend prioriza el código de barras exacto).
  const handleSearchSubmit = async () => {
    const term = query.trim();
    if (!term) return;

    if (results.length > 0) {
      addProduct(results[0]);
      return;
    }

    try {
      const products = await searchPosProducts(term);
      if (products.length > 0) {
        addProduct(products[0]);
      }
    } catch (error) {
      setSearchError(extractApiError(error, 'No se pudo buscar el producto escaneado.'));
    }
  };

  const handleIncrease = (productId) => {
    const result = changeCartQuantity(cart, productId, 1);
    setCart(result.items);
    setCartError(result.error);
  };

  const handleDecrease = (productId) => {
    const result = changeCartQuantity(cart, productId, -1);
    setCart(result.items);
    setCartError(result.error);
  };

  const handleRemove = (productId) => {
    setCart(removeProductFromCart(cart, productId));
    setCartError('');
  };

  const handleMethodChange = (nextMethod) => {
    setMethod(nextMethod);
    setPaymentFields(EMPTY_PAYMENT);
    setServerError('');
  };

  const resetPayment = () => {
    setMethod('efectivo');
    setPaymentFields(EMPTY_PAYMENT);
    setServerError('');
  };

  const handleConfirm = async () => {
    if (cart.length === 0) {
      setServerError('Agrega al menos un producto para cobrar.');
      return;
    }
    if (!paymentState.valid) {
      setServerError(paymentState.message || 'Completa los datos del pago.');
      return;
    }

    setSubmitting(true);
    setServerError('');

    const payload = {
      items: cart.map((item) => ({ productId: item.id, quantity: item.quantity })),
      paymentMethod: method,
    };

    if (method === 'efectivo') {
      payload.payment = { received: Number(paymentFields.received) };
    }
    if (method === 'mixto') {
      payload.payment = {
        cash: Number(paymentFields.cash),
        card: Number(paymentFields.card),
      };
    }

    try {
      const { sale } = await createSale(payload);
      setLastSale(sale);
      setCart([]);
      setCartError('');
      setQuery('');
      setResults([]);
      resetPayment();
    } catch (error) {
      setServerError(extractApiError(error, 'No se pudo registrar la venta. Intenta nuevamente.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleNewSale = () => {
    setLastSale(null);
    setCart([]);
    setCartError('');
    resetPayment();
    focusSearch();
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
            RF-3 / RF-4
          </span>
          <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            Punto de venta
          </span>
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">Punto de Venta (POS)</h2>
        <p className="mt-1 text-sm text-slate-600">
          Escanea o busca productos, arma el carrito y cobra en efectivo, tarjeta o pago mixto.
        </p>
      </header>

      {lastSale ? (
        <PosSaleSuccess sale={lastSale} onNewSale={handleNewSale} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            <PosSearchBar
              value={query}
              onChange={setQuery}
              onSubmit={handleSearchSubmit}
              loading={searching}
            />

            <PosSearchResults
              query={query}
              products={results}
              loading={searching}
              error={searchError}
              onSelect={addProduct}
            />

            {cartError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {cartError}
              </div>
            )}

            <PosCartList
              items={cart}
              onIncrease={handleIncrease}
              onDecrease={handleDecrease}
              onRemove={handleRemove}
            />

            {cart.length > 0 && (
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-xs">
                <span className="flex items-center gap-2 text-slate-600">
                  <ShoppingCart className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  {cart.reduce((sum, item) => sum + item.quantity, 0)} unidades en el carrito
                </span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {paymentState.valid || method === 'tarjeta' ? 'Listo para cobrar' : 'Completa el pago'}
                </span>
              </div>
            )}
          </div>

          <PosPaymentPanel
            total={total}
            method={method}
            onMethodChange={handleMethodChange}
            received={paymentFields.received}
            onReceivedChange={(value) =>
              setPaymentFields((prev) => ({ ...prev, received: value }))
            }
            cash={paymentFields.cash}
            onCashChange={(value) => setPaymentFields((prev) => ({ ...prev, cash: value }))}
            card={paymentFields.card}
            onCardChange={(value) => setPaymentFields((prev) => ({ ...prev, card: value }))}
            paymentState={paymentState}
            submitting={submitting}
            error={serverError}
            disabled={cart.length === 0}
            onConfirm={handleConfirm}
          />
        </div>
      )}
    </section>
  );
}
