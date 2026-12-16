import defaultDashboardRepository from './dashboard.repository.js';

const LAST_DAYS = 7;

export const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

const startOfDay = (date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};

const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

const toDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Rangos en hora local del servidor:
 * - today: 00:00 de hoy -> mañana 00:00
 * - last7Days: 6 días atrás 00:00 -> mañana 00:00 (7 días incluyendo hoy)
 * - week: lunes 00:00 de la semana actual -> mañana 00:00
 * - month: día 1 del mes actual 00:00 -> mañana 00:00
 */
export const buildDateRanges = (now = new Date()) => {
  const today = startOfDay(now);
  const tomorrow = addDays(today, 1);
  const daysSinceMonday = (today.getDay() + 6) % 7;

  return {
    today: { from: today, to: tomorrow },
    last7Days: { from: addDays(today, -(LAST_DAYS - 1)), to: tomorrow },
    week: { from: addDays(today, -daysSinceMonday), to: tomorrow },
    month: { from: new Date(today.getFullYear(), today.getMonth(), 1), to: tomorrow },
  };
};

const fillLastDays = (rows, { from }) => {
  const byDate = new Map(rows.map((row) => [row.date, row]));

  return Array.from({ length: LAST_DAYS }, (_, index) => {
    const date = toDateKey(addDays(from, index));
    const row = byDate.get(date);
    return {
      date,
      total: roundMoney(row?.total),
      transactions: row?.transactions || 0,
    };
  });
};

const formatStockAlerts = (products) =>
  products.map(({ id, name, stock, minStock, unit }) => ({ id, name, stock, minStock, unit }));

const getCashierMetrics = async ({ ranges, repository }) => {
  const [todaySummary, dailySales, lowStock] = await Promise.all([
    repository.getSalesSummary(ranges.today),
    repository.getDailySales(ranges.last7Days),
    repository.getLowStockProducts(),
  ]);

  // Lista blanca: el cajero nunca recibe costos, ganancias ni desglose financiero (RF-2).
  return {
    today: {
      sales: roundMoney(todaySummary.revenue),
      transactions: todaySummary.transactions || 0,
    },
    last7Days: fillLastDays(dailySales, ranges.last7Days),
    stockAlerts: formatStockAlerts(lowStock),
  };
};

const getAdminMetrics = async ({ ranges, repository }) => {
  const [todaySummary, weekSummary, monthSummary, dailySales, topProduct, lowStock, inventoryValue] =
    await Promise.all([
      repository.getSalesSummary(ranges.today),
      repository.getSalesSummary(ranges.week),
      repository.getSalesSummary(ranges.month),
      repository.getDailySales(ranges.last7Days),
      repository.getTopProduct(ranges.month),
      repository.getLowStockProducts(),
      repository.getInventoryValue(),
    ]);

  const transactions = todaySummary.transactions || 0;
  const grossRevenue = roundMoney(todaySummary.revenue);
  const costs = roundMoney(todaySummary.cost);

  return {
    today: {
      grossRevenue,
      costs,
      realProfit: roundMoney(grossRevenue - costs),
      transactions,
      averageTicket: transactions > 0 ? roundMoney(grossRevenue / transactions) : 0,
      cash: roundMoney(todaySummary.cash),
      card: roundMoney(todaySummary.card),
    },
    week: { sales: roundMoney(weekSummary.revenue), transactions: weekSummary.transactions || 0 },
    month: { sales: roundMoney(monthSummary.revenue), transactions: monthSummary.transactions || 0 },
    inventoryValue: roundMoney(inventoryValue),
    last7Days: fillLastDays(dailySales, ranges.last7Days),
    topProduct: topProduct
      ? {
          productId: topProduct.productId,
          name: topProduct.name,
          quantity: topProduct.quantity,
          revenue: roundMoney(topProduct.revenue),
        }
      : null,
    stockAlerts: formatStockAlerts(lowStock),
  };
};

export const getDashboardMetrics = async (
  { role, now = new Date() } = {},
  { repository = defaultDashboardRepository } = {}
) => {
  const ranges = buildDateRanges(now);
  const metrics =
    role === 'admin'
      ? await getAdminMetrics({ ranges, repository })
      : await getCashierMetrics({ ranges, repository });

  return {
    role: role === 'admin' ? 'admin' : 'cajero',
    currency: 'MXN',
    generatedAt: now.toISOString(),
    ...metrics,
  };
};
