import {
  createCategory,
  deleteCategory,
  getCategoryById,
  listCategories,
  updateCategory,
} from '../services/category.service.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createCategoryController = ({ categoryRepository } = {}) => {
  const list = asyncHandler(async (req, res) => {
    const result = await listCategories(req.query, { categoryRepository });
    return res.status(200).json({
      ok: true,
      ...result,
    });
  });

  const getById = asyncHandler(async (req, res) => {
    const category = await getCategoryById(req.params.id, { categoryRepository });
    return res.status(200).json({
      ok: true,
      category,
    });
  });

  const create = asyncHandler(async (req, res) => {
    const category = await createCategory(req.body, { categoryRepository });
    return res.status(201).json({
      ok: true,
      message: 'Categoría registrada correctamente.',
      category,
    });
  });

  const update = asyncHandler(async (req, res) => {
    const category = await updateCategory(req.params.id, req.body, { categoryRepository });
    return res.status(200).json({
      ok: true,
      message: 'Categoría actualizada correctamente.',
      category,
    });
  });

  const remove = asyncHandler(async (req, res) => {
    const category = await deleteCategory(req.params.id, { categoryRepository });
    return res.status(200).json({
      ok: true,
      message: 'Categoría eliminada correctamente.',
      category,
    });
  });

  return { list, getById, create, update, remove };
};
