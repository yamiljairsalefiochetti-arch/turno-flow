import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import {
  getDayOfWeek,
  isSlotInPast,
  minutesToTimeString,
  timeStringToMinutes,
  toLocalDateString,
  toLocalTimeString,
  toUtcDate
} from '../utils/time.js';
import { DateTime } from 'luxon';
import { emitAppointmentCreated } from '../sockets/socket.server.js';

// Mutex por comercio para serializar la reserva atómica en memoria
// evitando contención y bloqueos sobre el motor SQLite
const bookingLocks = new Map();

async function withBookingLock(businessId, fn) {
  const previousLock = bookingLocks.get(businessId) || Promise.resolve();
  let release;
  const currentLock = new Promise(resolve => { release = resolve; });
  bookingLocks.set(businessId, previousLock.then(() => currentLock).catch(() => currentLock));

  try {
    await previousLock;
    return await fn();
  } finally {
    release();
    if (bookingLocks.get(businessId) === currentLock) {
      bookingLocks.delete(businessId);
    }
  }
}

/**
 * Realiza la reserva atómica de un turno con bloqueo contra condiciones de carrera
 * y captura de excepciones SQLite_BUSY / P2034 devolviendo 409 Conflict.
 * @param {Object} params
 * @param {string} params.slug
 * @param {string} params.serviceId
 * @param {string} params.clientName
 * @param {string} params.clientPhone
 * @param {string} params.clientEmail
 * @param {string} params.startTime - String ISO o 'YYYY-MM-DD HH:mm'
 */
export async function createAppointmentAtomic({
  slug,
  serviceId,
  clientName,
  clientPhone,
  clientEmail,
  startTime
}) {
  // 1. Obtener comercio y servicio
  const business = await prisma.business.findUnique({
    where: { slug },
    include: { operatingHours: true }
  });

  if (!business) {
    throw new AppError(404, `Comercio '${slug}' no encontrado`);
  }

  const service = await prisma.service.findFirst({
    where: { id: serviceId, businessId: business.id, isActive: true }
  });

  if (!service) {
    throw new AppError(404, 'Servicio no encontrado o inactivo');
  }

  // 2. Parsear y normalizar fechas con Luxon considerando timezone del negocio
  let startUtc;
  let dateStr;
  let timeStr;

  if (startTime.includes('T') || startTime.endsWith('Z')) {
    // Si viene en formato ISO
    const dt = DateTime.fromISO(startTime).setZone(business.timezone);
    if (!dt.isValid) {
      throw new AppError(400, 'Formato de startTime ISO inválido');
    }
    dateStr = dt.toFormat('yyyy-MM-dd');
    timeStr = dt.toFormat('HH:mm');
    startUtc = dt.toUTC().toJSDate();
  } else {
    // Si viene en formato 'YYYY-MM-DD HH:mm'
    const parts = startTime.split(' ');
    dateStr = parts[0];
    timeStr = parts[1];
    startUtc = toUtcDate(dateStr, timeStr, business.timezone);
  }

  // 3. Validar que no sea horario pasado
  if (isSlotInPast(dateStr, timeStr, business.timezone)) {
    throw new AppError(400, 'No es posible reservar un turno en un horario que ya pasó');
  }

  // 4. Calcular horario de fin
  const endUtc = new Date(startUtc.getTime() + service.durationMinutes * 60000);
  const endTimeStr = minutesToTimeString(timeStringToMinutes(timeStr) + service.durationMinutes);

  // 5. Validar que caiga dentro de los horarios de atención del comercio
  const dayOfWeek = getDayOfWeek(dateStr, business.timezone);
  const daySchedules = business.operatingHours.filter(
    h => h.dayOfWeek === dayOfWeek && !h.isClosed
  );

  const startMinutes = timeStringToMinutes(timeStr);
  const endMinutes = timeStringToMinutes(endTimeStr);

  const isWithinHours = daySchedules.some(schedule => {
    const openMin = timeStringToMinutes(schedule.openTime);
    const closeMin = timeStringToMinutes(schedule.closeTime);
    return startMinutes >= openMin && endMinutes <= closeMin;
  });

  if (!isWithinHours) {
    throw new AppError(400, 'El horario solicitado no se encuentra dentro del rango de atención del comercio');
  }

  // 6. Transacción atómica para evitar sobreturnos por doble reserva simultánea
  // Se utiliza withBookingLock para evitar contención innecesaria sobre SQLite
  const newAppointment = await withBookingLock(business.id, async () => {
    try {
      return await prisma.$transaction(
        async (tx) => {
          // Verificar conflicto dentro de la transacción
          const conflict = await tx.appointment.findFirst({
            where: {
              businessId: business.id,
              status: { in: ['RESERVED', 'WAITING', 'IN_PROGRESS'] },
              AND: [
                { startTime: { lt: endUtc } },
                { endTime: { gt: startUtc } }
              ]
            }
          });

          if (conflict) {
            throw new AppError(
              409,
              'El horario seleccionado ya no está disponible. Por favor, selecciona otro horario.'
            );
          }

          // Generar número de ticket correlativo del día
          const countToday = await tx.appointment.count({
            where: { businessId: business.id, date: dateStr }
          });
          const queueTicket = `T-${String(countToday + 1).padStart(3, '0')}`;

          // Inserción atómica
          return await tx.appointment.create({
            data: {
              businessId: business.id,
              serviceId: service.id,
              clientName,
              clientPhone,
              clientEmail: clientEmail || null,
              date: dateStr,
              startTime: startUtc,
              endTime: endUtc,
              status: 'RESERVED',
              queueTicket
            },
            include: {
              service: true,
              business: true
            }
          });
        },
        {
          // En SQLite el aislamiento transaccional es serializable
          maxWait: 5000,
          timeout: 10000
        }
      );
    } catch (error) {
      // Si ya es un AppError (ej. 409 lanzado por el chequeo de conflicto), propagarlo
      if (error instanceof AppError) {
        throw error;
      }

      // Captura estricta de errores de bloqueo o concurrencia de SQLite / Prisma
      const isLockOrBusyError =
        error.code === 'P1008' || // Operations timed out
        error.code === 'P2024' || // Timed out fetching a new connection from the pool
        error.code === 'P2034' || // Transaction write conflict
        error.code === 'P2002' || // Unique constraint
        error.code === 'P2028' || // Transaction expired / closed
        error.message?.includes('SQLITE_BUSY') ||
        error.message?.includes('database is locked') ||
        error.message?.includes('Transaction failed') ||
        error.message?.includes('timed out') ||
        error.message?.includes('timeout') ||
        error.message?.includes('Operations timed out');

      if (isLockOrBusyError) {
        throw new AppError(
          409,
          'Conflicto de concurrencia: el horario acaba de ser reservado o la base de datos está ocupada. Intenta nuevamente.'
        );
      }

      throw error;
    }
  });

  // 7. Notificar en tiempo real a la sala del comercio
  emitAppointmentCreated(slug, {
    id: newAppointment.id,
    ticket: newAppointment.queueTicket,
    clientName: newAppointment.clientName,
    serviceName: newAppointment.service.name,
    date: newAppointment.date,
    startTimeLocal: toLocalTimeString(newAppointment.startTime, business.timezone),
    endTimeLocal: toLocalTimeString(newAppointment.endTime, business.timezone),
    status: newAppointment.status
  });

  return {
    id: newAppointment.id,
    ticket: newAppointment.queueTicket,
    businessSlug: slug,
    businessName: business.name,
    clientName: newAppointment.clientName,
    service: {
      id: service.id,
      name: service.name,
      durationMinutes: service.durationMinutes,
      price: service.price
    },
    date: newAppointment.date,
    startTimeLocal: toLocalTimeString(newAppointment.startTime, business.timezone),
    endTimeLocal: toLocalTimeString(newAppointment.endTime, business.timezone),
    startTimeUtc: newAppointment.startTime.toISOString(),
    endTimeUtc: newAppointment.endTime.toISOString(),
    status: newAppointment.status,
    createdAt: newAppointment.createdAt
  };
}
