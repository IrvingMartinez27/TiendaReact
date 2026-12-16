import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  searchProducts,
  updateProduct,
  updateProductStatus,
} from '../services/products.service.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createProductsController = ({ productRepository, repository } = {}) => {
  const repo = productRepository || repository;

  const search = asyncHandler(async (req, res) => {
    const term = req.query.q ?? req.query.search ?? '';
    const products = await searchProducts(term, { productRepository: repo });
    return res.status(200).json({ ok: true, products });
  });

  const list = asyncHandler(async (req, res) => {
    const result = await listProducts(req.query, { productRepository: repo });
    return res.status(200).json({
      ok: true,
      ...result,
    });
  });

  const getById = asyncHandler(async (req, res) => {
    const product = await getProductById(req.params.id, { productRepository: repo });
    return res.status(200).json({
      ok: true,
      product,
    });
  });

  const create = asyncHandler(async (req, res) => {
    const product = await createProduct(req.body, { productRepository: repo });
    return res.status(201).json({
      ok: true,
      message: 'Producto registrado correctamente.',
      product,
    });
  });

  const update = asyncHandler(async (req, res) => {
    const product = await updateProduct(req.params.id, req.body, { productRepository: repo });
    return res.status(200).json({
      ok: true,
      message: 'Producto actualizado correctamente.',
      product,
    });
  });

  const toggleStatus = asyncHandler(async (req, res) => {
    const product = await updateProductStatus(req.params.id, req.body, {
      productRepository: repo,
    });
    return res.status(200).json({
      ok: true,
      message: product.active
        ? 'Producto activado correctamente.'
        : 'Producto desactivado correctamente.',
      product,
    });
  });

  const remove = asyncHandler(async (req, res) => {
    const product = await deleteProduct(req.params.id, { productRepository: repo });
    return res.status(200).json({
      ok: true,
      message: 'Producto eliminado correctamente.',
      product,
    });
  });

  return { search, list, getById, create, update, toggleStatus, remove };
};
