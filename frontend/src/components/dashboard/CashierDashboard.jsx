import { Receipt, ShoppingBag } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters.js';
import MetricCard from './MetricCard.jsx';
import SalesLast7DaysChart from './SalesLast7DaysChart.jsx';
import StockAlertsPanel from './StockAlertsPanel.jsx';

export default function CashierDashboard({ metrics }) {
  const { today, last7Days, stockAlerts } = metrics;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <MetricCard label="Ventas del día" value={formatCurrency(today.sales)} icon={ShoppingBag} />
        <MetricCard label="Transacciones del día" value={today.transactions} icon={Receipt} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SalesLast7DaysChart days={last7Days} />
        <StockAlertsPanel alerts={stockAlerts} />
      </div>
    </div>
  );
}
