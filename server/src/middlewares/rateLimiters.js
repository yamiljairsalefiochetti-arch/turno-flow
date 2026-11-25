import rateLimit from 'express-rate-limit';

/**
 * Rate limiter estricto para rutas de administración (/api/b/:slug/admin/*).
 * Máximo 10 intentos fallidos cada 15 minutos por IP.
 * skipSuccessfulRequests: true evita bloquear al recepcionista legítimo mientras trabaja.
 */
export const adminRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Demasiados intentos de autenticación fallidos. Por favor intenta nuevamente en 15 minutos.'
  }
});

/**
 * Rate limiter estricto para onboarding de comercios (POST /api/businesses).
 * Máximo 5 peticiones cada 15 minutos por IP para frenar escaneos de x-platform-key.
 */
export const onboardingRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Demasiadas solicitudes de creación de comercio. Por favor intenta nuevamente en 15 minutos.'
  }
});

/**
 * Rate limiter moderado para reservas y check-in públicos.
 * Máximo 20 peticiones por minuto por IP para frenar bots sin afectar clientes en el mismo Wi-Fi.
 */
export const publicBookingRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Demasiadas solicitudes. Por favor espera un minuto antes de intentar nuevamente.'
  }
});
