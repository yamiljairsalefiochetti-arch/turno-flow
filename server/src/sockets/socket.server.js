import { Server } from 'socket.io';
import env from '../config/env.js';

let ioInstance = null;

/**
 * Inicializa Socket.io sobre el servidor HTTP existente
 * @param {import('http').Server} httpServer
 * @param {string} allowedOrigin
 */
export function initSocketServer(httpServer, allowedOrigin = env.CLIENT_URL) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigin,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      allowedHeaders: ['Content-Type', 'x-admin-pin', 'x-platform-key'],
      credentials: true
    }
  });

  ioInstance.on('connection', (socket) => {
    // Unirse a la sala del comercio para ver la fila en vivo
    socket.on('queue:join', ({ businessSlug }) => {
      if (businessSlug) {
        const room = `business:${businessSlug}`;
        socket.join(room);
      }
    });

    // Salir de la sala del comercio
    socket.on('queue:leave', ({ businessSlug }) => {
      if (businessSlug) {
        socket.leave(`business:${businessSlug}`);
      }
    });

    // Unirse al canal privado de un turno específico para recibir alertas personales
    socket.on('appointment:track', ({ appointmentId }) => {
      if (appointmentId) {
        socket.join(`appointment:${appointmentId}`);
      }
    });

    socket.on('disconnect', () => {
      // Desconexión limpia
    });
  });

  return ioInstance;
}

/**
 * Obtiene la instancia activa de Socket.io
 */
export function getIO() {
  return ioInstance;
}

/**
 * Emite la actualización global de la fila a la sala del comercio
 * @param {string} businessSlug
 * @param {Object} queueData
 */
export function emitQueueUpdated(businessSlug, queueData) {
  if (!ioInstance) return;
  ioInstance.to(`business:${businessSlug}`).emit('queue:updated', queueData);
}

/**
 * Emite un cambio de estado de turno a la sala del negocio y a la sala individual del cliente
 * @param {string} businessSlug
 * @param {string} appointmentId
 * @param {Object} payload
 */
export function emitAppointmentStatusChanged(businessSlug, appointmentId, payload) {
  if (!ioInstance) return;
  // A la sala del comercio
  ioInstance.to(`business:${businessSlug}`).emit('appointment:status-changed', payload);
  // A la sala particular del cliente
  if (appointmentId) {
    ioInstance.to(`appointment:${appointmentId}`).emit('appointment:status-changed', payload);
  }
}

/**
 * Emite evento de nuevo turno reservado
 * @param {string} businessSlug
 * @param {Object} appointment
 */
export function emitAppointmentCreated(businessSlug, appointment) {
  if (!ioInstance) return;
  ioInstance.to(`business:${businessSlug}`).emit('appointment:created', appointment);
}

/**
 * Emite actualización de la pantalla de sala de espera / TV
 * @param {string} businessSlug
 * @param {Object} displayData
 */
export function emitDisplayUpdated(businessSlug, displayData) {
  if (!ioInstance) return;
  ioInstance.to(`business:${businessSlug}`).emit('display:updated', displayData);
}
