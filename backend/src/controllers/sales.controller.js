import asyncHandler from '../utils/asyncHandler.js';
import {
  createSale,
  formatSaleDetail,
  getSaleById,
  listSales,
} from '../services/sales.service.js';

export const createSalesController = ({ repository } = {}) => {
  const create = asyncHandler(async (req, res) => {
    const { items, paymentMethod, payment } = req.body ?? {};
    const cashierId = req.user?.id ?? req.user?._id ?? req.user?.sub;

    const sale = await createSale(
      { items, paymentMethod, payment, cashierId },
      { repository }
    );

    return res.status(201).json({
      ok: true,
      message: 'Venta registrada correctamente.',
      data: formatSaleDetail(sale, { includeCost: req.user?.role === 'admin' }),
    });
  });

  const list = asyncHandler(async (req, res) => {
    const result = await listSales(
      { page: req.query.page, limit: req.query.limit },
      { repository }
    );

    return res.status(200).json({ ok: true, ...result });
  });

  const detail = asyncHandler(async (req, res) => {
    const sale = await getSaleById(
      req.params.id,
      { role: req.user?.role },
      { repository }
    );

    return res.status(200).json({ ok: true, data: sale });
  });

  return { create, list, detail };
};
