import { AppError } from '../utils/errors.js';

export function errorHandler(err, req, res, next) {
  // Manejo de errores operacionales conocidos
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      details: err.details || null
    });
  }

  // Manejo de errores de Prisma
  if (err.code === 'P2002') {
    return res.status(409).json({
      error: 'Conflicto: Ya existe un registro con esos datos únicos.'
    });
  }

  if (
    err.code === 'P1008' ||
    err.code === 'P2024' ||
    err.code === 'P2034' ||
    err.code === 'P2028' ||
    err.message?.includes('SQLITE_BUSY') ||
    err.message?.includes('database is locked') ||
    err.message?.includes('Operations timed out') ||
    err.message?.includes('timed out') ||
    err.message?.includes('timeout')
  ) {
    return res.status(409).json({
      error: 'Conflicto de concurrencia: el recurso está bloqueado o siendo modificado por otra solicitud. Intenta nuevamente.'
    });
  }

  console.error('[Unhandled Error]:', err);

  return res.status(500).json({
    error: 'Error interno del servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
}
