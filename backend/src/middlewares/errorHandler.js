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

export const errorHandler = (err, _req, res, _next) => {
  const statusCode = err?.statusCode || 500;
  const code = err?.code || 'INTERNAL_SERVER_ERROR';
  const message =
    err?.isOperational && err?.message
      ? err.message
      : 'Ocurrió un error interno en el servidor. Intenta nuevamente más tarde.';

  return res.status(statusCode).json({
    ok: false,
    error: { code, message },
  });
};
