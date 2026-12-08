const FIELD_LABELS = {
  _id: 'identificador',
  id: 'identificador',
  email: 'correo electrónico',
  correo: 'correo electrónico',
  name: 'nombre',
  nombre: 'nombre',
  barcode: 'código de barras',
  codigoBarras: 'código de barras',
  password: 'contraseña',
  role: 'rol',
  rol: 'rol',
};

const getFieldLabel = (field) => FIELD_LABELS[field] || field;

export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'APP_ERROR', details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

export const notFoundHandler = (req, _res, next) => {
  next(
    new AppError(
      `La ruta solicitada (${req.method} ${req.originalUrl}) no existe.`,
      404,
      'NOT_FOUND'
    )
  );
};

const formatValidationError = (err) => {
  const errors = Object.values(err.errors || {}).map((item) => ({
    field: item.path,
    message: item.message,
  }));

  return {
    statusCode: 422,
    code: 'VALIDATION_ERROR',
    message: 'Los datos enviados no cumplen con las validaciones requeridas.',
    details: errors,
  };
};

const formatCastError = (err) => {
  const field = getFieldLabel(err.path || 'identificador');

  return {
    statusCode: 400,
    code: 'INVALID_IDENTIFIER',
    message: `El formato del campo "${field}" no es válido.`,
    details: [
      {
        field: err.path || 'id',
        message: 'Identificador o tipo de dato inválido.',
      },
    ],
  };
};

const formatDuplicateKeyError = (err) => {
  const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
  const primaryField = duplicateFields[0];
  const label = primaryField ? getFieldLabel(primaryField) : 'dato único';

  return {
    statusCode: 409,
    code: 'DUPLICATE_KEY',
    message: `Ya existe un registro con el mismo ${label}.`,
    details: duplicateFields.map((field) => ({
      field,
      message: `El valor para "${getFieldLabel(field)}" ya está registrado.`,
    })),
  };
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let code = 'INTERNAL_SERVER_ERROR';
  let message = 'Ocurrió un error interno en el servidor. Intenta nuevamente más tarde.';
  let details;

  if (err instanceof AppError || err?.isOperational) {
    statusCode = err.statusCode || 500;
    code = err.code || 'APP_ERROR';
    message = err.message || message;
    details = err.details;
  } else if (err?.name === 'ValidationError') {
    ({ statusCode, code, message, details } = formatValidationError(err));
  } else if (err?.name === 'CastError') {
    ({ statusCode, code, message, details } = formatCastError(err));
  } else if (err?.code === 11000 || err?.cause?.code === 11000) {
    const duplicateSource = err?.code === 11000 ? err : err.cause;
    ({ statusCode, code, message, details } = formatDuplicateKeyError(duplicateSource));
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'El cuerpo de la petición contiene JSON malformado.';
  } else if (err?.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Tu sesión ha expirado. Inicia sesión nuevamente.';
  } else if (err?.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Token de autenticación inválido.';
  }

  const payload = {
    ok: false,
    error: {
      code,
      message,
    },
  };

  if (details && details.length > 0) {
    payload.error.details = details;
  }

  return res.status(statusCode).json(payload);
};
