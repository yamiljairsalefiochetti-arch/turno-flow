import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { hashPin } from '../utils/pinHash.js';

// Esquemas Zod de Validación

export const createServiceSchema = z.object({
  name: z.string().trim().min(1, 'El nombre del servicio es requerido'),
  durationMinutes: z.coerce.number().int().min(5, 'La duración mínima es de 5 minutos'),
  price: z.coerce.number().min(0, 'El precio no puede ser negativo').default(0),
  description: z.string().trim().optional().nullable(),
  isActive: z.boolean().optional().default(true)
});

export const updateServiceSchema = z.object({
  name: z.string().trim().min(1, 'El nombre no puede estar vacío').optional(),
  durationMinutes: z.coerce.number().int().min(5, 'La duración mínima es de 5 minutos').optional(),
  price: z.coerce.number().min(0, 'El precio no puede ser negativo').optional(),
  description: z.string().trim().optional().nullable(),
  isActive: z.boolean().optional()
}).refine(data => Object.keys(data).length > 0, {
  message: 'Debe incluir al menos un campo para actualizar'
});

const operatingHourItemSchema = z.object({
  dayOfWeek: z.coerce.number().int().min(0, 'dayOfWeek debe estar entre 0 y 6').max(6, 'dayOfWeek debe estar entre 0 y 6'),
  openTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'openTime debe tener formato HH:mm (ej. 09:00)'),
  closeTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'closeTime debe tener formato HH:mm (ej. 18:00)'),
  isClosed: z.boolean().default(false)
});

export const updateOperatingHoursSchema = z.union([
  z.array(operatingHourItemSchema).min(1, 'operatingHours debe contener al menos un día'),
  z.object({
    operatingHours: z.array(operatingHourItemSchema).min(1, 'operatingHours debe contener al menos un día')
  }).transform(data => data.operatingHours)
]);

export const updateSettingsSchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').optional(),
  slotIntervalMinutes: z.coerce.number().int().min(5, 'El intervalo debe ser de al menos 5 minutos').max(120, 'El intervalo no puede superar 120 minutos').optional(),
  adminPin: z.string().min(4, 'El PIN debe tener al menos 4 caracteres').optional()
}).refine(data => data.name !== undefined || data.slotIntervalMinutes !== undefined || data.adminPin !== undefined, {
  message: 'Debe especificar al menos un campo para actualizar (name, slotIntervalMinutes o adminPin)'
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').optional(),
  brandName: z.string().trim().optional().nullable(),
  phone: z.string().trim().optional().nullable(),
  email: z.string().trim().email('Email inválido').optional().nullable().or(z.literal('')),
  address: z.string().trim().optional().nullable(),
  groupKey: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'groupKey solo puede contener minúsculas, números y guiones')
    .optional()
    .nullable()
    .or(z.literal(''))
}).refine(data => Object.keys(data).length > 0, {
  message: 'Debe incluir al menos un campo para actualizar'
});

/**
 * POST /api/b/:slug/admin/services
 * Crea un nuevo servicio aislado por el business.id del slug
 */
export async function createService(req, res, next) {
  try {
    const businessId = req.business.id;
    const { name, durationMinutes, price, description, isActive } = req.body;

    const newService = await prisma.service.create({
      data: {
        businessId,
        name,
        durationMinutes,
        price: price ?? 0,
        description: description || null,
        isActive: isActive ?? true
      }
    });

    res.status(201).json({
      message: 'Servicio creado exitosamente',
      service: newService
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/b/:slug/admin/services/:serviceId
 * Actualiza nombre, precio, duración o estado de un servicio existente
 * Verificando que pertenezca al comercio (aislamiento por business.id)
 */
export async function updateService(req, res, next) {
  try {
    const businessId = req.business.id;
    const { serviceId } = req.params;
    const { name, durationMinutes, price, description, isActive } = req.body;

    if (!serviceId) {
      throw new AppError(400, 'serviceId es requerido');
    }

    // Aislamiento estricto y atómico por businessId
    const result = await prisma.service.updateMany({
      where: {
        id: serviceId,
        businessId
      },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(durationMinutes !== undefined ? { durationMinutes } : {}),
        ...(price !== undefined ? { price } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(isActive !== undefined ? { isActive } : {})
      }
    });

    if (result.count === 0) {
      throw new AppError(404, 'Servicio no encontrado para este comercio');
    }

    const updated = await prisma.service.findFirst({
      where: {
        id: serviceId,
        businessId
      }
    });

    res.json({
      message: 'Servicio actualizado exitosamente',
      service: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/b/:slug/admin/operating-hours
 * Actualiza la matriz completa de días (0..6) dentro de una transacción atómica de Prisma
 */
export async function updateOperatingHours(req, res, next) {
  try {
    const businessId = req.business.id;
    const hours = Array.isArray(req.body) ? req.body : req.body.operatingHours;

    const updatedHours = await prisma.$transaction(async (tx) => {
      // 1. Eliminar horarios anteriores para este comercio
      await tx.operatingHour.deleteMany({
        where: { businessId }
      });

      // 2. Insertar los nuevos horarios configurados
      await tx.operatingHour.createMany({
        data: hours.map(h => ({
          businessId,
          dayOfWeek: Number(h.dayOfWeek),
          openTime: h.openTime,
          closeTime: h.closeTime,
          isClosed: Boolean(h.isClosed)
        }))
      });

      // 3. Devolver los horarios persistidos
      return await tx.operatingHour.findMany({
        where: { businessId },
        orderBy: { dayOfWeek: 'asc' }
      });
    });

    res.json({
      message: 'Horarios de atención actualizados exitosamente',
      operatingHours: updatedHours
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/b/:slug/admin/settings
 * Actualiza parámetros generales del comercio como slotIntervalMinutes o name
 */
export async function updateSettings(req, res, next) {
  try {
    const businessId = req.business.id;
    const { name, slotIntervalMinutes, adminPin } = req.body;

    const updatedBusiness = await prisma.business.update({
      where: { id: businessId },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(slotIntervalMinutes !== undefined ? { slotIntervalMinutes } : {}),
        ...(adminPin !== undefined ? { adminPin: hashPin(adminPin) } : {})
      },
      select: {
        id: true,
        slug: true,
        name: true,
        brandName: true,
        email: true,
        phone: true,
        timezone: true,
        slotIntervalMinutes: true,
        updatedAt: true
      }
    });

    res.json({
      message: 'Configuración actualizada exitosamente',
      business: updatedBusiness
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/b/:slug/admin/settings
 * Devuelve todos los servicios (activos e inactivos), horarios y configuración del comercio
 */
export async function getAdminSettings(req, res, next) {
  try {
    const businessId = req.business.id;

    const business = await prisma.business.findUnique({
      where: { id: businessId },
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
        createdAt: true,
        updatedAt: true,
        operatingHours: {
          orderBy: { dayOfWeek: 'asc' }
        },
        services: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!business) {
      throw new AppError(404, 'Comercio no encontrado');
    }

    res.json(business);
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/b/:slug/admin/profile
 * Actualiza la información de la empresa: name, phone, email, address, groupKey
 */
export async function updateProfile(req, res, next) {
  try {
    const businessId = req.business.id;
    const { name, brandName, phone, email, address, groupKey } = req.body;

    const dataToUpdate = {};
    if (name !== undefined) dataToUpdate.name = name.trim();
    if (brandName !== undefined) dataToUpdate.brandName = brandName ? brandName.trim() : null;
    if (phone !== undefined) dataToUpdate.phone = phone ? phone.trim() : null;
    if (email !== undefined) dataToUpdate.email = email ? email.trim() : null;
    if (address !== undefined) dataToUpdate.address = address ? address.trim() : null;
    if (groupKey !== undefined) dataToUpdate.groupKey = groupKey ? groupKey.trim() : null;

    const updatedBusiness = await prisma.business.update({
      where: { id: businessId },
      data: dataToUpdate,
      select: {
        id: true,
        slug: true,
        name: true,
        brandName: true,
        phone: true,
        email: true,
        address: true,
        groupKey: true,
        timezone: true,
        slotIntervalMinutes: true,
        updatedAt: true
      }
    });

    res.json({
      message: 'Datos de la empresa actualizados exitosamente',
      business: updatedBusiness
    });
  } catch (error) {
    next(error);
  }
}
