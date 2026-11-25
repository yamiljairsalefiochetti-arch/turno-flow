import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import {
  getDayOfWeek,
  isSlotInPast,
  minutesToTimeString,
  timeStringToMinutes,
  toUtcDate
} from '../utils/time.js';

/**
 * Calcula dinámicamente los slots libres de un comercio para una fecha y servicio determinados
 * @param {Object} params
 * @param {string} params.slug
 * @param {string} params.date 'YYYY-MM-DD'
 * @param {string} params.serviceId
 */
export async function getAvailableSlots({ slug, date, serviceId }) {
  // 1. Obtener comercio y sus horarios
  const business = await prisma.business.findUnique({
    where: { slug },
    include: { operatingHours: true }
  });

  if (!business) {
    throw new AppError(404, `Comercio '${slug}' no encontrado`);
  }

  // 2. Obtener el servicio para conocer su duración
  const service = await prisma.service.findFirst({
    where: { id: serviceId, businessId: business.id, isActive: true }
  });

  if (!service) {
    throw new AppError(404, 'Servicio no encontrado o inactivo para este comercio');
  }

  // 3. Determinar el día de la semana (0 = Domingo .. 6 = Sábado)
  const dayOfWeek = getDayOfWeek(date, business.timezone);

  // 4. Filtrar horarios de atención para este día
  const daySchedules = business.operatingHours.filter(
    h => h.dayOfWeek === dayOfWeek && !h.isClosed
  );

  if (daySchedules.length === 0) {
    return {
      date,
      businessSlug: slug,
      service: {
        id: service.id,
        name: service.name,
        durationMinutes: service.durationMinutes
      },
      availableSlots: [],
      message: 'El comercio permanece cerrado en la fecha seleccionada.'
    };
  }

  // 5. Consultar turnos ya reservados que ocupan tiempo en esta fecha
  const existingAppointments = await prisma.appointment.findMany({
    where: {
      businessId: business.id,
      date,
      status: { in: ['RESERVED', 'WAITING', 'IN_PROGRESS'] }
    },
    select: {
      startTime: true,
      endTime: true
    }
  });

  const availableSlots = [];
  const duration = service.durationMinutes;
  const step = business.slotIntervalMinutes || 15;

  // 6. Barrido de ventanas horarias
  for (const schedule of daySchedules) {
    const openMin = timeStringToMinutes(schedule.openTime);
    const closeMin = timeStringToMinutes(schedule.closeTime);

    for (let currentMin = openMin; currentMin + duration <= closeMin; currentMin += step) {
      const slotStartTimeStr = minutesToTimeString(currentMin);
      const slotEndTimeStr = minutesToTimeString(currentMin + duration);

      // Si el turno ya pasó hoy, se descarta
      if (isSlotInPast(date, slotStartTimeStr, business.timezone)) {
        continue;
      }

      // Convertir a UTC para comparar con precisión
      const slotStartUtc = toUtcDate(date, slotStartTimeStr, business.timezone);
      const slotEndUtc = toUtcDate(date, slotEndTimeStr, business.timezone);

      // Condición de solapamiento: max(start1, start2) < min(end1, end2)
      const hasConflict = existingAppointments.some(app => {
        const appStart = new Date(app.startTime).getTime();
        const appEnd = new Date(app.endTime).getTime();
        const slotStart = slotStartUtc.getTime();
        const slotEnd = slotEndUtc.getTime();

        return Math.max(slotStart, appStart) < Math.min(slotEnd, appEnd);
      });

      if (!hasConflict) {
        availableSlots.push({
          time: slotStartTimeStr,
          endTime: slotEndTimeStr,
          startTimeUtc: slotStartUtc.toISOString(),
          endTimeUtc: slotEndUtc.toISOString()
        });
      }
    }
  }

  return {
    date,
    businessSlug: slug,
    timezone: business.timezone,
    service: {
      id: service.id,
      name: service.name,
      durationMinutes: service.durationMinutes,
      price: service.price
    },
    availableSlots,
    totalAvailable: availableSlots.length
  };
}
