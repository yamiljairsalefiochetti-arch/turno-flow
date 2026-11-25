import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { toLocalDateString, toLocalTimeString } from '../utils/time.js';

export async function getBusiness(req, res, next) {
  try {
    const { slug } = req.params;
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

    if (!business) {
      throw new AppError(404, `Comercio '${slug}' no encontrado`);
    }

    res.json(business);
  } catch (error) {
    next(error);
  }
}

export async function getBranches(req, res, next) {
  try {
    const { slug } = req.params;
    const selectFields = {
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
      createdAt: true
    };

    const business = await prisma.business.findUnique({
      where: { slug },
      select: selectFields
    });

    if (!business) {
      throw new AppError(404, `Comercio '${slug}' no encontrado`);
    }

    if (business.groupKey && business.groupKey.trim() !== '') {
      const branches = await prisma.business.findMany({
        where: {
          groupKey: business.groupKey
        },
        orderBy: { createdAt: 'asc' },
        select: selectFields
      });
      return res.json(branches);
    }

    // Si aún no tiene groupKey asignado, devolver sólo este local
    res.json([business]);
  } catch (error) {
    next(error);
  }
}

export async function getServices(req, res, next) {
  try {
    const { slug } = req.params;
    const business = await prisma.business.findUnique({
      where: { slug },
      select: {
        id: true,
        services: {
          where: { isActive: true },
          orderBy: { name: 'asc' }
        }
      }
    });

    if (!business) {
      throw new AppError(404, `Comercio '${slug}' no encontrado`);
    }

    res.json(business.services);
  } catch (error) {
    next(error);
  }
}

export async function getAdminAppointments(req, res, next) {
  try {
    const { slug } = req.params;
    const { date, status } = req.query;

    const business = req.business || await prisma.business.findUnique({ where: { slug } });
    if (!business) {
      throw new AppError(404, `Comercio '${slug}' no encontrado`);
    }

    const queryDate = date || toLocalDateString(new Date(), business.timezone);

    const whereClause = {
      businessId: business.id,
      date: queryDate
    };

    if (status) {
      whereClause.status = status;
    }

    const appointments = await prisma.appointment.findMany({
      where: whereClause,
      include: {
        service: true
      },
      orderBy: {
        startTime: 'asc'
      }
    });

    const formatted = appointments.map(app => ({
      id: app.id,
      ticket: app.queueTicket,
      clientName: app.clientName,
      clientPhone: app.clientPhone,
      clientEmail: app.clientEmail,
      serviceName: app.service.name,
      serviceDuration: app.service.durationMinutes,
      price: app.service.price,
      status: app.status,
      date: app.date,
      startTimeLocal: toLocalTimeString(app.startTime, business.timezone),
      endTimeLocal: toLocalTimeString(app.endTime, business.timezone),
      checkInTimeLocal: app.checkInTime ? toLocalTimeString(app.checkInTime, business.timezone) : null,
      createdAt: app.createdAt
    }));

    res.json({
      businessSlug: slug,
      date: queryDate,
      appointments: formatted,
      total: formatted.length
    });
  } catch (error) {
    next(error);
  }
}
