import mongoose from 'mongoose';
import { AppError } from '../middlewares/errorHandler.js';
import User from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = ['admin', 'cajero'];
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toSafeUser = (user) => {
  if (!user) return null;

  if (typeof user.toSafeObject === 'function') {
    return user.toSafeObject();
  }

  return {
    id: (user._id || user.id).toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

const assertValidId = (id, validator = (value) => mongoose.Types.ObjectId.isValid(value)) => {
  if (!id || typeof id !== 'string' || !validator(id)) {
    throw new AppError('El formato del campo "identificador" no es válido.', 400, 'INVALID_IDENTIFIER', [
      { field: 'id', message: 'Identificador de usuario inválido.' },
    ]);
  }
};

const buildFilterQuery = ({ search, role, active } = {}) => {
  const filter = {};

  if (typeof search === 'string' && search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  if (typeof role === 'string' && VALID_ROLES.includes(role)) {
    filter.role = role;
  }

  if (active === true || active === 'true') {
    filter.active = true;
  } else if (active === false || active === 'false') {
    filter.active = false;
  }

  return filter;
};

const defaultUserRepository = {
  isValidId: (id) => mongoose.Types.ObjectId.isValid(id),

  findPaginated: async ({ filter, skip, limit }) =>
    User.find(mongoose.trusted(filter)).sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),

  count: async (filter) => User.countDocuments(mongoose.trusted(filter)).exec(),

  findById: async (id) => User.findById(id).exec(),

  findByEmail: async (email) => User.findOne({ email }).exec(),

  create: async (payload) => User.create(payload),

  updateById: async (id, updates) => {
    const user = await User.findById(id).select('+password').exec();
    if (!user) return null;

    if (updates.name !== undefined) user.name = updates.name;
    if (updates.email !== undefined) user.email = updates.email;
    if (updates.role !== undefined) user.role = updates.role;
    if (updates.active !== undefined) user.active = updates.active;
    if (updates.password !== undefined) user.password = updates.password;

    await user.save();
    return user;
  },
};

const validateCreatePayload = ({ name, email, password, role = 'cajero', active = true } = {}) => {
  const errors = [];

  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';
  const cleanRole = typeof role === 'string' ? role.trim().toLowerCase() : 'cajero';

  if (cleanName.length < 2 || cleanName.length > 100) {
    errors.push({ field: 'name', message: 'El nombre debe tener entre 2 y 100 caracteres.' });
  }

  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    errors.push({ field: 'email', message: 'El formato del correo electrónico no es válido.' });
  }

  if (rawPassword.length < 6) {
    errors.push({
      field: 'password',
      message: 'La contraseña debe tener al menos 6 caracteres.',
    });
  }

  if (!VALID_ROLES.includes(cleanRole)) {
    errors.push({ field: 'role', message: 'El rol debe ser "admin" o "cajero".' });
  }

  if (typeof active !== 'boolean') {
    errors.push({ field: 'active', message: 'El estado debe ser verdadero o falso.' });
  }

  if (errors.length > 0) {
    throw new AppError(
      'Los datos del usuario no cumplen con las validaciones requeridas.',
      422,
      'VALIDATION_ERROR',
      errors
    );
  }

  return {
    name: cleanName,
    email: cleanEmail,
    password: rawPassword,
    role: cleanRole,
    active,
  };
};

const validateUpdatePayload = ({ name, email, password, role, active } = {}) => {
  const errors = [];
  const updates = {};

  if (name !== undefined) {
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (cleanName.length < 2 || cleanName.length > 100) {
      errors.push({ field: 'name', message: 'El nombre debe tener entre 2 y 100 caracteres.' });
    } else {
      updates.name = cleanName;
    }
  }

  if (email !== undefined) {
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      errors.push({ field: 'email', message: 'El formato del correo electrónico no es válido.' });
    } else {
      updates.email = cleanEmail;
    }
  }

  if (password !== undefined && password !== '') {
    if (typeof password !== 'string' || password.length < 6) {
      errors.push({
        field: 'password',
        message: 'La contraseña debe tener al menos 6 caracteres.',
      });
    } else {
      updates.password = password;
    }
  }

  if (role !== undefined) {
    const cleanRole = typeof role === 'string' ? role.trim().toLowerCase() : '';
    if (!VALID_ROLES.includes(cleanRole)) {
      errors.push({ field: 'role', message: 'El rol debe ser "admin" o "cajero".' });
    } else {
      updates.role = cleanRole;
    }
  }

  if (active !== undefined) {
    if (typeof active !== 'boolean') {
      errors.push({ field: 'active', message: 'El estado debe ser verdadero o falso.' });
    } else {
      updates.active = active;
    }
  }

  if (errors.length > 0) {
    throw new AppError(
      'Los datos enviados para actualizar el usuario no son válidos.',
      422,
      'VALIDATION_ERROR',
      errors
    );
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError(
      'Debes enviar al menos un campo válido para actualizar.',
      422,
      'EMPTY_UPDATE_PAYLOAD'
    );
  }

  return updates;
};

export const listUsers = async (
  { page = DEFAULT_PAGE, limit = DEFAULT_LIMIT, search, role, active } = {},
  { userRepository = defaultUserRepository } = {}
) => {
  const safePage = Math.max(1, Number.parseInt(page, 10) || DEFAULT_PAGE);
  const safeLimit = Math.min(MAX_LIMIT, Math.max(1, Number.parseInt(limit, 10) || DEFAULT_LIMIT));
  const skip = (safePage - 1) * safeLimit;
  const filter = buildFilterQuery({ search, role, active });

  const [users, total] = await Promise.all([
    userRepository.findPaginated({ filter, skip, limit: safeLimit }),
    userRepository.count(filter),
  ]);

  return {
    users: users.map(toSafeUser),
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
};

export const getUserById = async (id, { userRepository = defaultUserRepository } = {}) => {
  assertValidId(id, userRepository.isValidId);

  const user = await userRepository.findById(id);
  if (!user) {
    throw new AppError('Usuario no encontrado.', 404, 'USER_NOT_FOUND');
  }

  return toSafeUser(user);
};

export const createUser = async (payload, { userRepository = defaultUserRepository } = {}) => {
  const validData = validateCreatePayload(payload);

  const existing = await userRepository.findByEmail(validData.email);
  if (existing) {
    throw new AppError(
      'Ya existe un registro con el mismo correo electrónico.',
      409,
      'DUPLICATE_KEY',
      [{ field: 'email', message: 'El valor para "correo electrónico" ya está registrado.' }]
    );
  }

  const created = await userRepository.create(validData);
  return toSafeUser(created);
};

export const updateUser = async (
  id,
  payload,
  { actorId, userRepository = defaultUserRepository } = {}
) => {
  assertValidId(id, userRepository.isValidId);

  const updates = validateUpdatePayload(payload);
  const target = await userRepository.findById(id);

  if (!target) {
    throw new AppError('Usuario no encontrado.', 404, 'USER_NOT_FOUND');
  }

  const isSelf = actorId && actorId === id;
  if (isSelf && updates.active === false) {
    throw new AppError(
      'No puedes desactivar tu propia cuenta de administrador.',
      422,
      'SELF_MODIFICATION_NOT_ALLOWED'
    );
  }

  if (isSelf && updates.role && updates.role !== 'admin') {
    throw new AppError(
      'No puedes retirar tu propio rol de administrador.',
      422,
      'SELF_MODIFICATION_NOT_ALLOWED'
    );
  }

  if (updates.email && updates.email !== target.email) {
    const duplicate = await userRepository.findByEmail(updates.email);
    if (duplicate && (duplicate._id || duplicate.id).toString() !== id) {
      throw new AppError(
        'Ya existe un registro con el mismo correo electrónico.',
        409,
        'DUPLICATE_KEY',
        [{ field: 'email', message: 'El valor para "correo electrónico" ya está registrado.' }]
      );
    }
  }

  const updated = await userRepository.updateById(id, updates);
  return toSafeUser(updated);
};

export const setUserStatus = async (
  id,
  active,
  { actorId, userRepository = defaultUserRepository } = {}
) => {
  assertValidId(id, userRepository.isValidId);

  if (typeof active !== 'boolean') {
    throw new AppError('El campo "active" debe ser un valor booleano.', 422, 'VALIDATION_ERROR', [
      { field: 'active', message: 'El estado debe ser verdadero o falso.' },
    ]);
  }

  if (actorId && actorId === id && active === false) {
    throw new AppError(
      'No puedes desactivar tu propia cuenta de administrador.',
      422,
      'SELF_MODIFICATION_NOT_ALLOWED'
    );
  }

  const updated = await userRepository.updateById(id, { active });
  if (!updated) {
    throw new AppError('Usuario no encontrado.', 404, 'USER_NOT_FOUND');
  }

  return toSafeUser(updated);
};
