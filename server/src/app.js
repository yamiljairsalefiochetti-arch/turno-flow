import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes/index.js';
import { errorHandler } from './middlewares/errorHandler.js';
import env from './config/env.js';

export function createApp() {
  const app = express();

  // Confiar en el primer proxy (Railway, Render, Cloudflare) para leer la IP real (X-Forwarded-For)
  app.set('trust proxy', 1);

  // Cabeceras HTTP de seguridad
  app.use(helmet());

  // CORS estricto
  app.use(cors({
    origin: env.CLIENT_URL,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-admin-pin', 'x-platform-key'],
    credentials: true
  }));

  // Límite de payload JSON
  app.use(express.json({ limit: '100kb' }));

  // Rutas de la API
  app.use('/api', routes);

  // Manejador centralizado de errores
  app.use(errorHandler);

  return app;
}
