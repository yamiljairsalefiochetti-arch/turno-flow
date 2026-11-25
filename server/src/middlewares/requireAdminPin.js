import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { hashPin, verifyPin } from '../utils/pinHash.js';

/**
 * Middleware para validar el PIN de administración en rutas /admin/*
 * Requiere el header 'x-admin-pin'.
 */
export async function requireAdminPin(req, res, next) {
  try {
    const pin = req.headers['x-admin-pin'];
    const { slug } = req.params;

    if (!pin || typeof pin !== 'string') {
      throw new AppError(401, 'No autorizado: Cabecera x-admin-pin requerida');
    }

    // Buscar el comercio por slug
    const business = await prisma.business.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        name: true,
        brandName: true,
        email: true,
        phone: true,
        address: true,
        groupKey: true,
        timezone: true,
        slotIntervalMinutes: true,
        adminPin: true,
        createdAt: true,
        updatedAt: true
      }
    });

    if (!business) {
      throw new AppError(404, `Comercio con slug '${slug}' no encontrado`);
    }

    const { valid, needsRehash } = verifyPin(pin, business.adminPin);
    if (!valid) {
      throw new AppError(403, 'PIN de administración inválido');
    }

    // Migración transparente de PINs legacy en texto plano a scrypt
    if (needsRehash) {
      await prisma.business.update({
        where: { id: business.id },
        data: { adminPin: hashPin(pin) }
      });
    }

    // Dejar el business cargado en req SIN exponer adminPin
    const { adminPin: _removedPin, ...safeBusiness } = business;
    req.business = safeBusiness;
    next();
  } catch (error) {
    next(error);
  }
}
