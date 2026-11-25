import { createAppointmentAtomic } from '../services/appointment.service.js';
import {
  updateAppointmentStatus,
  callNextInQueue,
  checkInAppointment,
  getQueueStatus
} from '../services/queue.service.js';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { toLocalTimeString } from '../utils/time.js';

export async function createAppointment(req, res, next) {
  try {
    const { slug } = req.params;
    const { serviceId, clientName, clientPhone, clientEmail, startTime } = req.body;

    const appointment = await createAppointmentAtomic({
      slug,
      serviceId,
      clientName,
      clientPhone,
      clientEmail,
      startTime
    });

    res.status(201).json(appointment);
  } catch (error) {
    next(error);
  }
}

export async function getAppointmentById(req, res, next) {
  try {
    const { id } = req.params;
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        service: true,
        business: {
          select: {
            id: true,
            slug: true,
            name: true,
            timezone: true
          }
        }
      }
    });

    if (!appointment) {
      throw new AppError(404, 'Turno no encontrado');
    }

    // Si el turno está en espera, calcular turnos que tiene por delante
    let peopleAhead = 0;
    if (appointment.status === 'WAITING') {
      peopleAhead = await prisma.appointment.count({
        where: {
          businessId: appointment.businessId,
          date: appointment.date,
          status: 'WAITING',
          OR: [
            { checkInTime: { lt: appointment.checkInTime || appointment.startTime } },
            {
              checkInTime: appointment.checkInTime || appointment.startTime,
              startTime: { lt: appointment.startTime }
            }
          ]
        }
      });
    }

    res.json({
      id: appointment.id,
      ticket: appointment.queueTicket,
      businessSlug: appointment.business.slug,
      businessName: appointment.business.name,
      clientName: appointment.clientName,
      serviceName: appointment.service.name,
      serviceDuration: appointment.service.durationMinutes,
      date: appointment.date,
      startTimeLocal: toLocalTimeString(appointment.startTime, appointment.business.timezone),
      endTimeLocal: toLocalTimeString(appointment.endTime, appointment.business.timezone),
      status: appointment.status,
      peopleAhead,
      checkInTimeLocal: appointment.checkInTime 
        ? toLocalTimeString(appointment.checkInTime, appointment.business.timezone) 
        : null
    });
  } catch (error) {
    next(error);
  }
}

export async function checkIn(req, res, next) {
  try {
    const { id } = req.params;
    const result = await checkInAppointment(id);
    res.json({
      message: 'Check-in realizado con éxito',
      appointment: result
    });
  } catch (error) {
    next(error);
  }
}

export async function updateStatus(req, res, next) {
  try {
    const { slug, id } = req.params;
    const { status } = req.body;

    const updated = await updateAppointmentStatus({
      slug,
      businessId: req.business.id,
      appointmentId: id,
      newStatus: status
    });

    res.json({
      message: `Turno actualizado a estado ${status}`,
      appointment: updated
    });
  } catch (error) {
    next(error);
  }
}

export async function callNext(req, res, next) {
  try {
    const { slug } = req.params;
    const result = await callNextInQueue(slug, req.business.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
