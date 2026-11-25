import { io } from 'socket.io-client';

export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_WS_URL || import.meta.env.VITE_API_URL || (
  import.meta.env.DEV ? 'http://localhost:3001' : ''
);

let socketInstance = null;

/**
 * Retorna la instancia singleton de Socket.io
 */
export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 15,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000
    });
  }
  return socketInstance;
}

/**
 * Se une a la sala de espera en vivo de un comercio
 * @param {string} businessSlug
 */
export function joinBusinessQueue(businessSlug) {
  const socket = getSocket();
  if (businessSlug && socket) {
    socket.emit('queue:join', { businessSlug });
  }
}

/**
 * Sale de la sala de espera de un comercio
 * @param {string} businessSlug
 */
export function leaveBusinessQueue(businessSlug) {
  const socket = getSocket();
  if (businessSlug && socket) {
    socket.emit('queue:leave', { businessSlug });
  }
}

/**
 * Se une al canal de seguimiento en tiempo real de un turno individual
 * @param {string} appointmentId
 */
export function trackAppointment(appointmentId) {
  const socket = getSocket();
  if (appointmentId && socket) {
    socket.emit('appointment:track', { appointmentId });
  }
}
