import { Router } from 'express';
import { getAppointmentById, checkIn } from '../controllers/appointment.controller.js';
import { publicBookingRateLimiter } from '../middlewares/rateLimiters.js';

const router = Router();

// Consultar estado de un turno y posición en fila por su ID
router.get('/:id', getAppointmentById);

// Auto check-in del cliente al llegar al establecimiento
router.post('/:id/check-in', publicBookingRateLimiter, checkIn);

export default router;
