import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { getNowInTimezone, toLocalDateString, toLocalTimeString } from '../utils/time.js';
import { emitQueueUpdated, emitAppointmentStatusChanged, emitDisplayUpdated } from '../sockets/socket.server.js';
import { getDisplayData } from '../controllers/display.controller.js';

/**
 * Obtiene el estado consolidado de la fila virtual de un comercio para el día de hoy
 * @param {string} slug 
 */
export async function getQueueStatus(slug) {
  const business = await prisma.business.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      name: true,
      timezone: true
    }
  });

  if (!business) {
    throw new AppError(404, `Comercio '${slug}' no encontrado`);
  }

  const todayStr = toLocalDateString(new Date(), business.timezone);

  // Obtener turnos de hoy en estados relevantes para la fila
  const activeAppointments = await prisma.appointment.findMany({
    where: {
      businessId: business.id,
      date: todayStr,
      status: { in: ['WAITING', 'IN_PROGRESS', 'COMPLETED'] }
    },
    include: {
      service: true
    },
    orderBy: {
      createdAt: 'asc'
    }
  });

  const inProgressApp = activeAppointments.find(a => a.status === 'IN_PROGRESS');
  const waitingApps = activeAppointments
    .filter(a => a.status === 'WAITING')
    .sort((a, b) => {
      const timeA = a.checkInTime ? new Date(a.checkInTime).getTime() : new Date(a.startTime).getTime();
      const timeB = b.checkInTime ? new Date(b.checkInTime).getTime() : new Date(b.startTime).getTime();
      return timeA - timeB;
    });

  // Cálculo de tiempo estimado acumulativo
  let accumulatedWaitMinutes = 0;
  if (inProgressApp) {
    // Estimación base para el que está en progreso (mínimo 5 min)
    accumulatedWaitMinutes += Math.max(5, inProgressApp.service.durationMinutes);
  }

  const waitingQueue = waitingApps.map((app, index) => {
    const estimatedWait = accumulatedWaitMinutes;
    accumulatedWaitMinutes += app.service.durationMinutes;

    return {
      id: app.id,
      ticket: app.queueTicket || `T-${index + 1}`,
      clientName: app.clientName,
      serviceName: app.service.name,
      serviceDuration: app.service.durationMinutes,
      position: index + 1,
      estimatedWaitMinutes: estimatedWait,
      startTimeLocal: toLocalTimeString(app.startTime, business.timezone),
      checkInTimeLocal: app.checkInTime ? toLocalTimeString(app.checkInTime, business.timezone) : null
    };
  });

  const inProgressData = inProgressApp ? {
    id: inProgressApp.id,
    ticket: inProgressApp.queueTicket,
    clientName: inProgressApp.clientName,
    serviceName: inProgressApp.service.name,
    serviceDuration: inProgressApp.service.durationMinutes,
    startedAtLocal: toLocalTimeString(inProgressApp.updatedAt, business.timezone)
  } : null;

  return {
    businessSlug: slug,
    businessName: business.name,
    timezone: business.timezone,
    date: todayStr,
    inProgress: inProgressData,
    waitingQueue,
    totalWaiting: waitingQueue.length
  };
}

/**
 * Notifica a los sockets de la sala del negocio el estado actual de la fila
 * @param {string} slug 
 */
export async function broadcastQueueUpdate(slug) {
  const queueData = await getQueueStatus(slug);
  emitQueueUpdated(slug, queueData);

  try {
    const displayData = await getDisplayData(slug);
    emitDisplayUpdated(slug, displayData);
  } catch (err) {
    // No interrumpir flujo si falla el display
  }

  return queueData;
}

/**
 * Actualiza el estado de un turno y despacha eventos en tiempo real
 * @param {Object} params
 * @param {string} params.slug
 * @param {string} params.appointmentId
 * @param {string} params.newStatus
 */
export async function updateAppointmentStatus({ slug, businessId, appointmentId, newStatus }) {
  const appointment = await prisma.appointment.findFirst({
    where: {
      id: appointmentId,
      ...(businessId ? { businessId } : { business: { slug } })
    },
    include: {
      business: {
        select: { id: true, slug: true, timezone: true }
      },
      service: true
    }
  });

  if (!appointment) {
    throw new AppError(404, 'Turno no encontrado para este comercio');
  }

  if (appointment.business.slug !== slug) {
    throw new AppError(400, 'El turno no pertenece al comercio especificado');
  }

  const validStatuses = ['RESERVED', 'WAITING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
  if (!validStatuses.includes(newStatus)) {
    throw new AppError(400, `Estado inválido: ${newStatus}`);
  }

  const updateData = { status: newStatus };
  if (newStatus === 'WAITING' && !appointment.checkInTime) {
    updateData.checkInTime = new Date();
  }

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: updateData,
    include: { service: true }
  });

  // Emitir evento particular del turno
  emitAppointmentStatusChanged(slug, appointmentId, {
    appointmentId: updated.id,
    ticket: updated.queueTicket,
    previousStatus: appointment.status,
    newStatus: updated.status,
    message: newStatus === 'IN_PROGRESS'
      ? '¡Es tu turno! Por favor dirígete al mostrador de atención.'
      : `El estado de tu turno ha cambiado a ${newStatus}.`
  });

  // Re-calcular y emitir la fila completa a la sala
  await broadcastQueueUpdate(slug);

  return updated;
}

/**
 * Acción de mostrador: Finaliza el actual (si hay) y pasa al siguiente en espera a IN_PROGRESS
 * @param {string} slug
 */
export async function callNextInQueue(slug, businessId) {
  const business = businessId
    ? await prisma.business.findUnique({
        where: { id: businessId },
        select: { id: true, slug: true, timezone: true }
      })
    : await prisma.business.findUnique({
        where: { slug },
        select: { id: true, slug: true, timezone: true }
      });
  if (!business) {
    throw new AppError(404, 'Comercio no encontrado');
  }

  const todayStr = toLocalDateString(new Date(), business.timezone);

  return await prisma.$transaction(async (tx) => {
    // 1. Finalizar turno actualmente en progreso
    const currentInProgress = await tx.appointment.findFirst({
      where: {
        businessId: business.id,
        date: todayStr,
        status: 'IN_PROGRESS'
      }
    });

    if (currentInProgress) {
      await tx.appointment.update({
        where: { id: currentInProgress.id },
        data: { status: 'COMPLETED' }
      });
    }

    // 2. Buscar el siguiente en espera (más antiguo en check-in o startTime)
    const nextWaiting = await tx.appointment.findFirst({
      where: {
        businessId: business.id,
        date: todayStr,
        status: 'WAITING'
      },
      orderBy: [
        { checkInTime: 'asc' },
        { startTime: 'asc' }
      ],
      include: { service: true }
    });

    if (!nextWaiting) {
      return { message: 'No hay más clientes en espera en la fila virtual.', called: null };
    }

    // 3. Poner en progreso
    const calledAppointment = await tx.appointment.update({
      where: { id: nextWaiting.id },
      data: { status: 'IN_PROGRESS' },
      include: { service: true }
    });

    return {
      message: `Llamando al cliente ${calledAppointment.clientName} (Ticket: ${calledAppointment.queueTicket})`,
      called: calledAppointment
    };
  }).then(async (result) => {
    if (result.called) {
      emitAppointmentStatusChanged(slug, result.called.id, {
        appointmentId: result.called.id,
        ticket: result.called.queueTicket,
        newStatus: 'IN_PROGRESS',
        message: '¡Es tu turno! Por favor acércate a recepción / sillón de atención.'
      });
    }
    await broadcastQueueUpdate(slug);
    return result;
  });
}

/**
 * Auto Check-in de cliente: Pasa su turno de RESERVED a WAITING
 * @param {string} appointmentId
 */
export async function checkInAppointment(appointmentId) {
  const appointment = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      business: {
        select: { id: true, slug: true, name: true, timezone: true }
      },
      service: true
    }
  });

  if (!appointment) {
    throw new AppError(404, 'Turno no encontrado');
  }

  if (appointment.status === 'WAITING' || appointment.status === 'IN_PROGRESS') {
    return { appointment, message: 'El turno ya se encuentra en la fila virtual.' };
  }

  if (appointment.status !== 'RESERVED') {
    throw new AppError(400, `No se puede hacer check-in en un turno con estado '${appointment.status}'`);
  }

  const updated = await prisma.appointment.update({
    where: { id: appointmentId },
    data: {
      status: 'WAITING',
      checkInTime: new Date()
    },
    include: {
      service: true,
      business: {
        select: { id: true, slug: true, name: true, timezone: true }
      }
    }
  });

  // Notificar
  await broadcastQueueUpdate(appointment.business.slug);
  emitAppointmentStatusChanged(appointment.business.slug, updated.id, {
    appointmentId: updated.id,
    ticket: updated.queueTicket,
    newStatus: 'WAITING',
    message: 'Check-in confirmado. Has ingresado a la fila virtual.'
  });

  return updated;
}
