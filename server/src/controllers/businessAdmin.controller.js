import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { hashPin } from '../utils/pinHash.js';

/**
 * Genera un slug en kebab-case sin acentos ni caracteres especiales
 */
export function slugify(text) {
  if (!text) return '';
  return text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Elimina diacríticos/acentos
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-') // Reemplaza caracteres no alfanuméricos por guión
    .replace(/^-+|-+$/g, ''); // Remueve guiones iniciales y finales
}

const operatingHourItemSchema = z.object({
  dayOfWeek: z.number().int().min(0, 'dayOfWeek debe estar entre 0 y 6').max(6, 'dayOfWeek debe estar entre 0 y 6'),
  openTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'openTime debe tener formato HH:mm (ej. 09:00)'),
  closeTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'closeTime debe tener formato HH:mm (ej. 18:00)'),
  isClosed: z.boolean().default(false)
});

const serviceItemSchema = z.object({
  name: z.string().trim().min(1, 'El nombre del servicio es requerido'),
  description: z.string().optional().nullable(),
  durationMinutes: z.coerce.number().int().min(5, 'durationMinutes debe ser de al menos 5 minutos'),
  price: z.coerce.number().min(0, 'price no puede ser negativo').default(0)
});

export const createBusinessSchema = z.object({
  name: z.string().trim().min(2, 'name debe tener al menos 2 caracteres'),
  brandName: z.string().trim().optional().nullable(),
  slug: z.string().trim().optional().or(z.literal('')),
  timezone: z.string().trim().min(1).default('America/Argentina/Mendoza'),
  slotIntervalMinutes: z.coerce.number().int().min(5).default(15),
  adminPin: z.string().min(4, 'adminPin debe tener al menos 4 caracteres'),
  operatingHours: z.array(operatingHourItemSchema).min(1, 'operatingHours debe contener al menos un día').optional(),
  services: z.array(serviceItemSchema).min(1).optional(),
  initialService: serviceItemSchema.optional(),
  phone: z.string().trim().optional().nullable(),
  email: z.string().trim().email('Email inválido').optional().nullable().or(z.literal('')),
  address: z.string().trim().optional().nullable(),
  groupKey: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'groupKey solo puede contener minúsculas, números y guiones')
    .optional()
    .nullable()
    .or(z.literal('')),
  copyFromSlug: z.string().trim().optional().nullable()
}).transform((data) => {
  const resolvedSlug = (data.slug && data.slug.trim()) ? slugify(data.slug) : slugify(data.name);

  let servicesList = data.services || [];
  if (servicesList.length === 0 && data.initialService) {
    servicesList = [data.initialService];
  }

  return {
    ...data,
    slug: resolvedSlug,
    services: servicesList
  };
}).refine(data => data.copyFromSlug || (data.services && data.services.length > 0), {
  message: 'Debe incluir al menos un servicio inicial (services o initialService) o especificar copyFromSlug',
  path: ['services']
}).refine(data => data.copyFromSlug || (data.operatingHours && data.operatingHours.length > 0), {
  message: 'Debe incluir operatingHours o especificar copyFromSlug',
  path: ['operatingHours']
}).refine(data => data.slug && data.slug.length >= 2, {
  message: 'No se pudo generar un slug válido de al menos 2 caracteres a partir del nombre ingresado',
  path: ['slug']
});

export async function createBusiness(req, res, next) {
  try {
    const {
      name,
      brandName,
      slug,
      timezone,
      slotIntervalMinutes,
      adminPin,
      operatingHours,
      services,
      phone,
      email,
      address,
      groupKey,
      copyFromSlug
    } = req.body;

    // Verificar si el slug ya existe antes de la transacción
    const existingBusiness = await prisma.business.findUnique({
      where: { slug },
      select: { id: true }
    });

    if (existingBusiness) {
      throw new AppError(409, `El comercio con el slug '${slug}' ya existe. Por favor elige otro.`);
    }

    let resolvedOperatingHours = operatingHours || [];
    let resolvedServices = services || [];
    let resolvedTimezone = timezone || 'America/Argentina/Mendoza';
    let resolvedSlotInterval = slotIntervalMinutes || 15;
    let resolvedGroupKey = groupKey ? groupKey.trim() : null;
    let resolvedBrandName = brandName ? brandName.trim() : null;

    if (copyFromSlug) {
      const source = await prisma.business.findUnique({
        where: { slug: copyFromSlug },
        select: {
          id: true,
          slug: true,
          name: true,
          brandName: true,
          timezone: true,
          slotIntervalMinutes: true,
          groupKey: true,
          operatingHours: { orderBy: { dayOfWeek: 'asc' } },
          services: { where: { isActive: true }, orderBy: { name: 'asc' } }
        }
      });

      if (!source) {
        throw new AppError(404, `Comercio origen '${copyFromSlug}' no encontrado para clonar`);
      }

      if (resolvedOperatingHours.length === 0) {
        resolvedOperatingHours = source.operatingHours.map(oh => ({
          dayOfWeek: oh.dayOfWeek,
          openTime: oh.openTime,
          closeTime: oh.closeTime,
          isClosed: Boolean(oh.isClosed)
        }));
      }

      if (resolvedServices.length === 0) {
        resolvedServices = source.services.map(s => ({
          name: s.name,
          description: s.description || null,
          durationMinutes: s.durationMinutes,
          price: s.price ?? 0
        }));
      }

      if (!req.body.timezone && source.timezone) {
        resolvedTimezone = source.timezone;
      }
      if (!req.body.slotIntervalMinutes && source.slotIntervalMinutes) {
        resolvedSlotInterval = source.slotIntervalMinutes;
      }

      // Si no se especificó brandName explícito, heredar el de la sucursal origen
      if (!resolvedBrandName) {
        resolvedBrandName = source.brandName || source.name;
      }

      // Si no se especificó groupKey explícito, asociarlo al groupKey del origen o a su slug
      if (!resolvedGroupKey) {
        resolvedGroupKey = source.groupKey || source.slug;
      }

      // Asegurar que el origen también tenga groupKey asignado para vincular ambas sucursales
      if (!source.groupKey) {
        await prisma.business.update({
          where: { id: source.id },
          data: { groupKey: resolvedGroupKey }
        });
      }
    }

    // Creación atómica dentro de una transacción de Prisma
    const newBusiness = await prisma.$transaction(async (tx) => {
      // Re-verificación dentro de la transacción contra condiciones de carrera
      const conflictCheck = await tx.business.findUnique({
        where: { slug }
      });
      if (conflictCheck) {
        throw new AppError(409, `El comercio con el slug '${slug}' ya existe.`);
      }

      return await tx.business.create({
        data: {
          name,
          brandName: resolvedBrandName,
          slug,
          phone: phone ? phone.trim() : null,
          email: email ? email.trim() : null,
          address: address ? address.trim() : null,
          groupKey: resolvedGroupKey,
          timezone: resolvedTimezone,
          slotIntervalMinutes: resolvedSlotInterval,
          adminPin: hashPin(adminPin),
          operatingHours: {
            create: resolvedOperatingHours.map(oh => ({
              dayOfWeek: oh.dayOfWeek,
              openTime: oh.openTime,
              closeTime: oh.closeTime,
              isClosed: Boolean(oh.isClosed)
            }))
          },
          services: {
            create: resolvedServices.map(s => ({
              name: s.name,
              description: s.description || null,
              durationMinutes: s.durationMinutes,
              price: s.price ?? 0,
              isActive: true
            }))
          }
        },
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
            where: { isActive: true },
            orderBy: { name: 'asc' }
          }
        }
      });
    });

    res.status(201).json({
      message: 'Comercio creado exitosamente',
      business: newBusiness
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return next(new AppError(409, `El comercio con el slug '${req.body?.slug}' ya existe.`));
    }
    next(error);
  }
}

export async function listBusinesses(req, res, next) {
  try {
    const { groupKey } = req.query;
    const where = {};
    if (groupKey) {
      where.groupKey = groupKey;
    }

    const businesses = await prisma.business.findMany({
      where,
      orderBy: { createdAt: 'desc' },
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
        createdAt: true,
        services: {
          where: { isActive: true },
          take: 3,
          select: {
            id: true,
            name: true,
            durationMinutes: true,
            price: true
          }
        }
      }
    });

    res.json(businesses);
  } catch (error) {
    next(error);
  }
}
