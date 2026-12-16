import {
  Banknote,
  Boxes,
  CalendarDays,
  CalendarRange,
  CreditCard,
  PiggyBank,
  Receipt,
  ShoppingBag,
  Ticket,
  TrendingDown,
} from 'lucide-react';
import { formatCurrency } from '../../utils/formatters.js';
import MetricCard from './MetricCard.jsx';
import SalesLast7DaysChart from './SalesLast7DaysChart.jsx';
import StockAlertsPanel from './StockAlertsPanel.jsx';
import TopProductCard from './TopProductCard.jsx';

const SectionTitle = ({ children }) => (
  <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{children}</h3>
);

export default function AdminDashboard({ metrics }) {
  const { today, week, month, inventoryValue, last7Days, topProduct, stockAlerts } = metrics;

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <SectionTitle>Hoy</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Ingresos brutos" value={formatCurrency(today.grossRevenue)} icon={ShoppingBag} />
          <MetricCard label="Costos" value={formatCurrency(today.costs)} icon={TrendingDown} />
          <MetricCard
            label="Ganancias reales"
            value={formatCurrency(today.realProfit)}
            hint="Ingresos brutos menos costos"
            icon={PiggyBank}
            tone={today.realProfit < 0 ? 'negative' : 'default'}
          />
          <MetricCard label="Transacciones" value={today.transactions} icon={Receipt} />
          <MetricCard label="Ticket promedio" value={formatCurrency(today.averageTicket)} icon={Ticket} />
          <MetricCard label="Efectivo" value={formatCurrency(today.cash)} icon={Banknote} />
          <MetricCard label="Tarjeta" value={formatCurrency(today.card)} icon={CreditCard} />
        </div>
      </section>

      <section className="space-y-3">
        <SectionTitle>Periodo e inventario</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <MetricCard
            label="Ventas de la semana"
            value={formatCurrency(week.sales)}
            hint={`${week.transactions} transacción(es) desde el lunes`}
            icon={CalendarDays}
          />
          <MetricCard
            label="Ventas del mes"
            value={formatCurrency(month.sales)}
            hint={`${month.transactions} transacción(es) desde el día 1`}
            icon={CalendarRange}
          />
          <MetricCard
            label="Valor de inventario"
            value={formatCurrency(inventoryValue)}
            hint="Costo × existencias de productos activos"
            icon={Boxes}
          />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SalesLast7DaysChart days={last7Days} />
        </div>
        <TopProductCard product={topProduct} />
      </div>

      <StockAlertsPanel alerts={stockAlerts} />
    </div>
  );
}
