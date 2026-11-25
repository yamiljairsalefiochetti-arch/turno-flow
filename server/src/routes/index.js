import { Router } from 'express';
import { prisma } from '../utils/prisma.js';
import businessRoutes from './business.routes.js';
import appointmentRoutes from './appointment.routes.js';
import businessAdminRoutes from './businessAdmin.routes.js';

const router = Router();

// Health check para Railway, Render y UptimeRobot
router.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: 'ok',
      db: 'connected',
      timestamp: new Date().toISOString(),
      service: 'turno-flow-server'
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      db: 'unreachable',
      timestamp: new Date().toISOString(),
      service: 'turno-flow-server'
    });
  }
});

// Rutas de administración y alta de comercios /api/businesses
router.use('/businesses', businessAdminRoutes);

// Rutas por comercio /api/b/:slug/...
router.use('/b', businessRoutes);

// Rutas directas de turnos /api/appointments/...
router.use('/appointments', appointmentRoutes);

export default router;
