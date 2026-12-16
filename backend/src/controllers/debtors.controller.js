import { createDebtor, listDebtors, payDebtor } from '../services/debtors.service.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createDebtorsController = ({ debtorRepository } = {}) => {
  const list = asyncHandler(async (req, res) => {
    const result = await listDebtors(req.query, { debtorRepository });
    return res.status(200).json({
      ok: true,
      ...result,
    });
  });

  const create = asyncHandler(async (req, res) => {
    const debtor = await createDebtor(
      req.body,
      { createdBy: req.user?.id },
      { debtorRepository }
    );
    return res.status(201).json({
      ok: true,
      message: 'Persona deudora registrada correctamente.',
      debtor,
    });
  });

  const pay = asyncHandler(async (req, res) => {
    const debtor = await payDebtor(req.params.id, { debtorRepository });
    return res.status(200).json({
      ok: true,
      message: 'Deuda liquidada correctamente.',
      debtor,
    });
  });

  return { list, create, pay };
};
