import { roundMoney } from '../utils/money.js';
import defaultProductsRepository from './products.repository.js';

const RESULT_LIMIT = 20;

const normalizeProduct = (product) => ({
  id: String(product._id ?? product.id ?? ''),
  barcode: product.barcode ?? '',
  name: product.name,
  salePrice: roundMoney(product.salePrice),
  stock: Number(product.stock) || 0,
  unit: product.unit ?? 'pieza',
});

const priority = (product, term) => {
  const normalizedTerm = term.toLowerCase();
  const barcode = String(product.barcode ?? '');
  const name = String(product.name ?? '').toLowerCase();

  // Coincidencia exacta de código de barras primero (RNF de rendimiento).
  if (barcode === term) return 0;
  if (name.startsWith(normalizedTerm)) return 1;
  if (barcode.startsWith(term)) return 2;
  return 3;
};

/**
 * Búsqueda para el POS: una consulta vacía devuelve [] sin error (RF-3).
 * Solo expone campos públicos; nunca costos ni ganancias.
 */
export const searchProducts = async (
  term,
  { repository = defaultProductsRepository } = {}
) => {
  const search = String(term ?? '').trim();
  if (search.length === 0) {
    return [];
  }

  const products = await repository.search(search);

  return products
    .slice()
    .sort((a, b) => {
      const byPriority = priority(a, search) - priority(b, search);
      if (byPriority !== 0) return byPriority;
      return String(a.name).localeCompare(String(b.name), 'es');
    })
    .slice(0, RESULT_LIMIT)
    .map(normalizeProduct);
};
