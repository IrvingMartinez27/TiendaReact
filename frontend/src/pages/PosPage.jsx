import PosCartList from '../components/pos/PosCartList.jsx';
import PosPaymentPanel from '../components/pos/PosPaymentPanel.jsx';
import PosSearchBar from '../components/pos/PosSearchBar.jsx';

// Datos de ejemplo solo para el layout. Se reemplazarán por datos reales en entregas posteriores.
const SAMPLE_ITEMS = [
  { id: 'p1', name: 'Coca-Cola 600 ml', price: 18, quantity: 2 },
  { id: 'p2', name: 'Sabritas Original 45 g', price: 19.5, quantity: 1 },
  { id: 'p3', name: 'Leche Lala Entera 1 L', price: 28, quantity: 3 },
];

export default function PosPage() {
  const total = SAMPLE_ITEMS.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
            RF-3 / RF-4
          </span>
          <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            Sprint 2
          </span>
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">Punto de Venta (POS)</h2>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <PosSearchBar />
          <PosCartList items={SAMPLE_ITEMS} />
        </div>
        <PosPaymentPanel total={total} />
      </div>
    </section>
  );
}