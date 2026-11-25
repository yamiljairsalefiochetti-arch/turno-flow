import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middlewares/validate.js';
import { requireAdminPin } from '../middlewares/requireAdminPin.js';
import { adminRateLimiter, publicBookingRateLimiter } from '../middlewares/rateLimiters.js';
import {
  getBusiness,
  getServices,
  getAdminAppointments,
  getBranches
} from '../controllers/business.controller.js';
import { getAvailability } from '../controllers/availability.controller.js';
import {
  createAppointment,
  updateStatus,
  callNext
} from '../controllers/appointment.controller.js';
import { getQueue } from '../controllers/queue.controller.js';
import { getDisplay } from '../controllers/display.controller.js';
import { exportAppointmentsExcel } from '../controllers/export.controller.js';
import {
  createService,
  updateService,
  updateOperatingHours,
  updateSettings,
  updateProfile,
  getAdminSettings,
  createServiceSchema,
  updateServiceSchema,
  updateOperatingHoursSchema,
  updateSettingsSchema,
  updateProfileSchema
} from '../controllers/adminConfig.controller.js';

const router = Router();

// Esquemas de validación Zod
const availabilityQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date debe tener formato YYYY-MM-DD'),
  serviceId: z.string().min(1, 'serviceId es requerido')
});

const createAppointmentSchema = z.object({
  serviceId: z.string().min(1, 'serviceId es requerido'),
  clientName: z.string().min(2, 'clientName debe tener al menos 2 caracteres'),
  clientPhone: z.string().min(5, 'clientPhone debe tener al menos 5 caracteres'),
  clientEmail: z.string().email('clientEmail debe ser un email válido').optional().or(z.literal('')),
  startTime: z.string().min(5, 'startTime es requerido')
});

const updateStatusSchema = z.object({
  status: z.enum(['RESERVED', 'WAITING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'])
});

// ==========================================
// Rutas Públicas de Cliente (Tenant por :slug)
// ==========================================

// Info pública del comercio y sus servicios
router.get('/:slug', getBusiness);

// Sucursales asociadas al mismo grupo
router.get('/:slug/branches', getBranches);

// Servicios del comercio
router.get('/:slug/services', getServices);

// Disponibilidad dinámica de slots
router.get(
  '/:slug/availability',
  validate({ query: availabilityQuerySchema }),
  getAvailability
);

// Reserva atómica de turno
router.post(
  '/:slug/appointments',
  publicBookingRateLimiter,
  validate({ body: createAppointmentSchema }),
  createAppointment
);

// Estado de la fila virtual en vivo
router.get('/:slug/queue', getQueue);

// Pantalla pública de Sala de Espera / TV (/display/:slug)
router.get('/:slug/display', getDisplay);

// ==========================================
// Rutas de Administración del Comercio (/admin/*)
// Protegidas con rate limit estricto y middleware requireAdminPin (header x-admin-pin)
// ==========================================
router.use('/:slug/admin', adminRateLimiter);

// Exportar historial de turnos y solicitantes en Excel (.xlsx)
router.get('/:slug/admin/export', requireAdminPin, exportAppointmentsExcel);

// Listar turnos del día para el panel
router.get('/:slug/admin/appointments', requireAdminPin, getAdminAppointments);

// Cambiar estado de un turno
router.patch(
  '/:slug/admin/appointments/:id/status',
  requireAdminPin,
  validate({ body: updateStatusSchema }),
  updateStatus
);

// Llamar al siguiente turno en fila (mostrador)
router.post('/:slug/admin/queue/next', requireAdminPin, callNext);

// ==========================================
// Configuración de Servicios, Horarios y Ajustes (/admin/*)
// Protegidas con middleware requireAdminPin
// ==========================================

// Obtener datos completos de administración (servicios, horarios y parámetros)
router.get('/:slug/admin/settings', requireAdminPin, getAdminSettings);

// Crear nuevo servicio
router.post(
  '/:slug/admin/services',
  requireAdminPin,
  validate({ body: createServiceSchema }),
  createService
);

// Editar servicio existente
router.patch(
  '/:slug/admin/services/:serviceId',
  requireAdminPin,
  validate({ body: updateServiceSchema }),
  updateService
);

// Actualizar horarios de atención (transacción Prisma)
router.put(
  '/:slug/admin/operating-hours',
  requireAdminPin,
  validate({ body: updateOperatingHoursSchema }),
  updateOperatingHours
);

// Actualizar configuración general (slotIntervalMinutes, name)
router.patch(
  '/:slug/admin/settings',
  requireAdminPin,
  validate({ body: updateSettingsSchema }),
  updateSettings
);

// Actualizar datos de la empresa (name, phone, email, address, groupKey)
router.patch(
  '/:slug/admin/profile',
  requireAdminPin,
  validate({ body: updateProfileSchema }),
  updateProfile
);

export default router;
