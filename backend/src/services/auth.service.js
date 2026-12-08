import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import User from '../models/User.js';
import { signToken } from '../utils/jwt.js';

const DUMMY_BCRYPT_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

const defaultUserRepository = {
  findByEmailWithPassword: (email) => User.findOne({ email }).select('+password').exec(),
  findById: (id) => User.findById(id).exec(),
};

const toSafeUser = (user) => {
  if (typeof user.toSafeObject === 'function') {
    return user.toSafeObject();
  }

  return {
    id: (user._id || user.id).toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
  };
};

const verifyUserPassword = async (user, plainPassword) => {
  if (typeof user.comparePassword === 'function') {
    return user.comparePassword(plainPassword);
  }
  return bcrypt.compare(plainPassword, user.password || '');
};

export const authenticateCredentials = async (
  { email, password } = {},
  {
    userRepository = defaultUserRepository,
    jwtSecret = env.jwtSecret,
    jwtExpiresIn = env.jwtExpiresIn,
  } = {}
) => {
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  const validationErrors = [];
  if (!normalizedEmail) {
    validationErrors.push({ field: 'email', message: 'El correo electrónico es obligatorio.' });
  }
  if (!rawPassword) {
    validationErrors.push({ field: 'password', message: 'La contraseña es obligatoria.' });
  }

  if (validationErrors.length > 0) {
    throw new AppError(
      'Debes ingresar correo electrónico y contraseña.',
      422,
      'VALIDATION_ERROR',
      validationErrors
    );
  }

  const user = await userRepository.findByEmailWithPassword(normalizedEmail);

  if (!user) {
    await bcrypt.compare(rawPassword, DUMMY_BCRYPT_HASH);
    throw new AppError(
      'Correo electrónico o contraseña incorrectos.',
      401,
      'INVALID_CREDENTIALS'
    );
  }

  const passwordMatches = await verifyUserPassword(user, rawPassword);
  if (!passwordMatches) {
    throw new AppError(
      'Correo electrónico o contraseña incorrectos.',
      401,
      'INVALID_CREDENTIALS'
    );
  }

  if (!user.active) {
    throw new AppError(
      'Tu cuenta se encuentra desactivada. Contacta al administrador.',
      403,
      'ACCOUNT_INACTIVE'
    );
  }

  const safeUser = toSafeUser(user);
  const token = await signToken(
    {
      sub: safeUser.id,
      email: safeUser.email,
      role: safeUser.role,
      name: safeUser.name,
    },
    { secret: jwtSecret, expiresIn: jwtExpiresIn }
  );

  return {
    token,
    expiresIn: jwtExpiresIn,
    user: safeUser,
  };
};

export const getActiveUserProfile = async (
  userId,
  { userRepository = defaultUserRepository } = {}
) => {
  const user = await userRepository.findById(userId);

  if (!user) {
    throw new AppError(
      'La sesión ya no es válida. Inicia sesión nuevamente.',
      401,
      'TOKEN_USER_NOT_FOUND'
    );
  }

  if (!user.active) {
    throw new AppError(
      'Tu cuenta se encuentra desactivada. Contacta al administrador.',
      403,
      'ACCOUNT_INACTIVE'
    );
  }

  return toSafeUser(user);
};
