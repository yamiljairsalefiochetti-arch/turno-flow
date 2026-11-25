import { useState, useEffect, useCallback, useRef } from 'react';
import { getSocket, joinBusinessQueue, leaveBusinessQueue, trackAppointment } from '../services/socket.js';
import { getQueue } from '../services/api.js';

/**
 * Hook para suscribirse en tiempo real a la fila virtual de un negocio y al seguimiento de un turno
 * @param {string} businessSlug
 * @param {string} [appointmentId]
 * @param {Function} [onStatusChange] Callback cuando cambia el estado del turno
 */
export function useQueueSocket(businessSlug, appointmentId = null, onStatusChange = null) {
  const [queueData, setQueueData] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [lastNotification, setLastNotification] = useState(null);
  const onStatusChangeRef = useRef(onStatusChange);

  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  // Carga inicial REST de la fila
  const fetchQueue = useCallback(async () => {
    if (!businessSlug) return;
    try {
      const data = await getQueue(businessSlug);
      setQueueData(data);
    } catch (err) {
      console.warn('Error fetching initial queue:', err);
    }
  }, [businessSlug]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  useEffect(() => {
    if (!businessSlug) return;

    const socket = getSocket();

    const updateConnectionState = () => {
      setIsConnected(socket.connected);
      setConnectionStatus(socket.connected ? 'connected' : 'connecting');
    };

    updateConnectionState();

    // Unirse a las salas correspondientes
    joinBusinessQueue(businessSlug);
    if (appointmentId) {
      trackAppointment(appointmentId);
    }

    const handleConnect = () => {
      updateConnectionState();
      // Re-unirse al reconectar
      joinBusinessQueue(businessSlug);
      if (appointmentId) {
        trackAppointment(appointmentId);
      }
      fetchQueue();
    };

    const handleDisconnect = () => {
      updateConnectionState();
    };

    const handleQueueUpdated = (data) => {
      setQueueData(data);
    };

    const handleAppointmentStatusChanged = (payload) => {
      setLastNotification(payload);
      if (onStatusChangeRef.current) {
        onStatusChangeRef.current(payload);
      }
    };

    const handleAppointmentCreated = () => {
      // Al crearse un turno, actualizar fila
      fetchQueue();
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('queue:updated', handleQueueUpdated);
    socket.on('appointment:status-changed', handleAppointmentStatusChanged);
    socket.on('appointment:created', handleAppointmentCreated);

    return () => {
      leaveBusinessQueue(businessSlug);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('queue:updated', handleQueueUpdated);
      socket.off('appointment:status-changed', handleAppointmentStatusChanged);
      socket.off('appointment:created', handleAppointmentCreated);
    };
  }, [businessSlug, appointmentId, fetchQueue]);

  return {
    queueData,
    isConnected,
    connectionStatus,
    lastNotification,
    refreshQueue: fetchQueue
  };
}
