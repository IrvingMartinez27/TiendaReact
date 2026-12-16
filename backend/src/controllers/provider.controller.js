import {
  createProvider,
  deleteProvider,
  getProviderById,
  listProviders,
  updateProvider,
} from '../services/provider.service.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createProviderController = ({ providerRepository } = {}) => {
  const list = asyncHandler(async (req, res) => {
    const result = await listProviders(req.query, { providerRepository });
    return res.status(200).json({
      ok: true,
      ...result,
    });
  });

  const getById = asyncHandler(async (req, res) => {
    const provider = await getProviderById(req.params.id, { providerRepository });
    return res.status(200).json({
      ok: true,
      provider,
    });
  });

  const create = asyncHandler(async (req, res) => {
    const provider = await createProvider(req.body, { providerRepository });
    return res.status(201).json({
      ok: true,
      message: 'Proveedor registrado correctamente.',
      provider,
    });
  });

  const update = asyncHandler(async (req, res) => {
    const provider = await updateProvider(req.params.id, req.body, { providerRepository });
    return res.status(200).json({
      ok: true,
      message: 'Proveedor actualizado correctamente.',
      provider,
    });
  });

  const remove = asyncHandler(async (req, res) => {
    const provider = await deleteProvider(req.params.id, { providerRepository });
    return res.status(200).json({
      ok: true,
      message: 'Proveedor eliminado correctamente.',
      provider,
    });
  });

  return { list, getById, create, update, remove };
};
