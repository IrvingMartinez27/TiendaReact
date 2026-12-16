import {
  createUser,
  getUserById,
  listUsers,
  setUserStatus,
  updateUser,
} from '../services/users.service.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createUsersController = ({ userRepository } = {}) => {
  const index = asyncHandler(async (req, res) => {
    const { page, limit, search, role, active } = req.query;
    const result = await listUsers({ page, limit, search, role, active }, { userRepository });

    return res.status(200).json({
      ok: true,
      ...result,
    });
  });

  const show = asyncHandler(async (req, res) => {
    const user = await getUserById(req.params.id, { userRepository });
    return res.status(200).json({ ok: true, user });
  });

  const store = asyncHandler(async (req, res) => {
    const user = await createUser(req.body, { userRepository });
    return res.status(201).json({
      ok: true,
      message: 'Usuario creado correctamente.',
      user,
    });
  });

  const update = asyncHandler(async (req, res) => {
    const user = await updateUser(req.params.id, req.body, {
      actorId: req.user?.id,
      userRepository,
    });

    return res.status(200).json({
      ok: true,
      message: 'Usuario actualizado correctamente.',
      user,
    });
  });

  const toggleStatus = asyncHandler(async (req, res) => {
    const user = await setUserStatus(req.params.id, req.body?.active, {
      actorId: req.user?.id,
      userRepository,
    });

    return res.status(200).json({
      ok: true,
      message: user.active
        ? 'Cuenta de usuario activada correctamente.'
        : 'Cuenta de usuario desactivada correctamente.',
      user,
    });
  });

  const deactivate = asyncHandler(async (req, res) => {
    const user = await setUserStatus(req.params.id, false, {
      actorId: req.user?.id,
      userRepository,
    });

    return res.status(200).json({
      ok: true,
      message: 'Cuenta de usuario desactivada correctamente.',
      user,
    });
  });

  return { index, show, store, update, toggleStatus, deactivate };
};
