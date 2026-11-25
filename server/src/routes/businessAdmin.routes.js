import { Router } from 'express';
import { requirePlatformKey } from '../middlewares/requirePlatformKey.js';
import { validate } from '../middlewares/validate.js';
import { onboardingRateLimiter } from '../middlewares/rateLimiters.js';
import {
  createBusiness,
  createBusinessSchema,
  listBusinesses
} from '../controllers/businessAdmin.controller.js';

const router = Router();

// GET /api/businesses: Listado de comercios para accesos rápidos
router.get('/', listBusinesses);

// POST /api/businesses: Creación de comercio protegida con rate limit y requirePlatformKey
router.post(
  '/',
  onboardingRateLimiter,
  requirePlatformKey,
  validate({ body: createBusinessSchema }),
  createBusiness
);

export default router;
