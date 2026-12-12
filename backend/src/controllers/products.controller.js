import asyncHandler from '../utils/asyncHandler.js';
import { searchProducts } from '../services/products.service.js';

export const createProductsController = ({ repository } = {}) => {
  const search = asyncHandler(async (req, res) => {
    const term = req.query.q ?? req.query.search ?? '';
    const products = await searchProducts(term, { repository });

    return res.status(200).json({ ok: true, products });
  });

  return { search };
};
