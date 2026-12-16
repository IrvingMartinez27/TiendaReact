const currencyFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 });

const shortDayFormatter = new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric' });
const longDayFormatter = new Intl.DateTimeFormat('es-MX', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const dateTimeFormatter = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

// "2026-12-09" -> fecha local (evita el corrimiento de zona horaria de new Date("YYYY-MM-DD"))
const parseDateKey = (dateKey) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const formatCurrency = (value) => currencyFormatter.format(Number(value) || 0);
export const formatNumber = (value) => numberFormatter.format(Number(value) || 0);
export const formatShortDay = (dateKey) => shortDayFormatter.format(parseDateKey(dateKey));
export const formatLongDay = (dateKey) => longDayFormatter.format(parseDateKey(dateKey));
export const formatDateTime = (isoString) => dateTimeFormatter.format(new Date(isoString));
