import dotenv from 'dotenv';
dotenv.config();

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

const DEV_INSECURE_KEYS = new Set([
  'supersecretplatformkey',
  'jair1992',
  'changeme',
  'secret',
  'dev'
]);

if (isProduction) {
  const missingOrInsecure = [];

  if (!process.env.DATABASE_URL || process.env.DATABASE_URL === 'file:./dev.db') {
    missingOrInsecure.push('DATABASE_URL (debe estar definido y no usar file:./dev.db)');
  }

  if (
    !process.env.PLATFORM_ADMIN_KEY ||
    DEV_INSECURE_KEYS.has(process.env.PLATFORM_ADMIN_KEY) ||
    process.env.PLATFORM_ADMIN_KEY.length < 32
  ) {
    missingOrInsecure.push('PLATFORM_ADMIN_KEY (debe tener al menos 32 caracteres y no usar valores de desarrollo)');
  }

  if (!process.env.CLIENT_URL || process.env.CLIENT_URL === '*') {
    missingOrInsecure.push('CLIENT_URL (debe definir el origen explícito del frontend en producción)');
  }

  if (missingOrInsecure.length > 0) {
    throw new Error(
      `[TurnoFlow Config] Variables de entorno inválidas o faltantes en producción:\n - ${missingOrInsecure.join('\n - ')}`
    );
  }
}

export const PLATFORM_ADMIN_KEY = process.env.PLATFORM_ADMIN_KEY || 'supersecretplatformkey';
export const PORT = Number(process.env.PORT) || 3001;
export const DATABASE_URL = process.env.DATABASE_URL || 'file:./dev.db';
export const CLIENT_URL = process.env.CLIENT_URL || process.env.CORS_ORIGIN || 'http://localhost:5173';
export const CORS_ORIGIN = CLIENT_URL;

export const env = {
  NODE_ENV,
  PLATFORM_ADMIN_KEY,
  PORT,
  DATABASE_URL,
  CLIENT_URL,
  CORS_ORIGIN
};

export default env;
