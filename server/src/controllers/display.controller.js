import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { toLocalDateString } from '../utils/time.js';

/**
 * Obtiene los datos públicos para la Pantalla de Sala de Espera / TV (/display/:slug)
 * Devuelve solo id, ticketNumber, status, service.name y updatedAt
 * de los turnos del día en estado IN_PROGRESS y WAITING (sin datos personales del cliente).
 */
export async function getDisplayData(slug) {
  const business = await prisma.business.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      timezone: true
    }
  });

  if (!business) {
    throw new AppError(404, `Comercio '${slug}' no encontrado`);
  }

  const todayStr = toLocalDateString(new Date(), business.timezone);

  const appointments = await prisma.appointment.findMany({
    where: {
      businessId: business.id,
      date: todayStr,
      status: { in: ['IN_PROGRESS', 'WAITING'] }
    },
    include: {
      service: {
        select: { name: true }
      }
    },
    orderBy: [
      { checkInTime: 'asc' },
      { startTime: 'asc' }
    ]
  });

  const inProgressList = appointments
    .filter(a => a.status === 'IN_PROGRESS')
    .map(a => ({
      id: a.id,
      ticketNumber: a.queueTicket || `T-${a.id.slice(-3).toUpperCase()}`,
      status: a.status,
      service: { name: a.service.name },
      updatedAt: a.updatedAt
    }));

  const waitingList = appointments
    .filter(a => a.status === 'WAITING')
    .map(a => ({
      id: a.id,
      ticketNumber: a.queueTicket || `T-${a.id.slice(-3).toUpperCase()}`,
      status: a.status,
      service: { name: a.service.name },
      updatedAt: a.updatedAt
    }));

  return {
    businessName: business.name,
    businessSlug: business.slug,
    date: todayStr,
    inProgress: inProgressList,
    waiting: waitingList,
    totalInProgress: inProgressList.length,
    totalWaiting: waitingList.length
  };
}

export async function getDisplay(req, res, next) {
  try {
    const { slug } = req.params;
    const data = await getDisplayData(slug);
    res.json(data);
  } catch (error) {
    next(error);
  }
}
