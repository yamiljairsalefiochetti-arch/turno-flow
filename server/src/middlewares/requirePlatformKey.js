import { AppError } from '../utils/errors.js';
import { PLATFORM_ADMIN_KEY } from '../config/env.js';
import { timingSafeStringEqual } from '../utils/pinHash.js';

/**
 * Middleware para validar la clave maestra de plataforma en rutas de alta y administración global.
 * Valida la cabecera 'x-platform-key' contra process.env.PLATFORM_ADMIN_KEY en tiempo constante.
 */
export function requirePlatformKey(req, res, next) {
  try {
    const platformKey = req.headers['x-platform-key'];

    if (!platformKey || typeof platformKey !== 'string') {
      throw new AppError(401, 'No autorizado: Cabecera x-platform-key requerida');
    }

    const expectedKey = process.env.PLATFORM_ADMIN_KEY || PLATFORM_ADMIN_KEY;

    if (!timingSafeStringEqual(platformKey, expectedKey)) {
      throw new AppError(403, 'Clave maestra de plataforma inválida');
    }

    next();
  } catch (error) {
    next(error);
  }
}
