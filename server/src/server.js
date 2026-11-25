import http from 'http';
import env from './config/env.js';
import { createApp } from './app.js';
import { initSocketServer } from './sockets/socket.server.js';
import { prisma } from './utils/prisma.js';

const app = createApp();
const server = http.createServer(app);

// Inicializar Socket.io sobre el servidor HTTP con CORS estricto
const io = initSocketServer(server, env.CLIENT_URL);

server.listen(env.PORT, () => {
  console.log(`🚀 [TurnoFlow Server] Corriendo en http://localhost:${env.PORT}`);
  console.log(`🔌 [TurnoFlow Socket.io] Escuchando conexiones WS (CORS: ${env.CLIENT_URL})`);
});

let isShuttingDown = false;

async function gracefulShutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n🛑 [TurnoFlow Server] Señal ${signal} recibida. Cerrando conexiones limpiamente...`);

  const forceExitTimer = setTimeout(() => {
    console.error('⚠️ [TurnoFlow Server] Tiempo de espera agotado al cerrar. Forzando salida.');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    await new Promise((resolve) => {
      io.close(() => {
        console.log('🔌 [TurnoFlow Socket.io] Conexiones WS cerradas.');
        resolve();
      });
    });

    await new Promise((resolve, reject) => {
      server.close((err) => {
        if (err) return reject(err);
        console.log('🌐 [TurnoFlow Server] Servidor HTTP cerrado.');
        resolve();
      });
    });

    await prisma.$disconnect();
    console.log('🗄️ [TurnoFlow Prisma] Conexión a base de datos cerrada.');

    clearTimeout(forceExitTimer);
    process.exit(0);
  } catch (err) {
    console.error('❌ [TurnoFlow Server] Error durante el apagado limpio:', err);
    process.exit(1);
  }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
