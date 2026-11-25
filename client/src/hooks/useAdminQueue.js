import { useState, useEffect, useCallback } from 'react';
import {
  getAdminAppointments,
  updateAppointmentStatus,
  callNextInQueue
} from '../services/api.js';
import { getSocket, joinBusinessQueue, leaveBusinessQueue } from '../services/socket.js';
import { getTodayDateString } from '../utils/formatters.js';

const PIN_STORAGE_KEY_PREFIX = 'turnoflow_admin_pin_';

/**
 * Hook de administración para gestionar turnos y fila de un comercio
 * @param {string} slug
 */
export function useAdminQueue(slug) {
  const [pin, setPinState] = useState(() => {
    return sessionStorage.getItem(`${PIN_STORAGE_KEY_PREFIX}${slug}`) || '';
  });
  const [isPinAuthenticated, setIsPinAuthenticated] = useState(false);
  const [date, setDate] = useState(getTodayDateString());
  const [statusFilter, setStatusFilter] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const savePin = useCallback((newPin) => {
    sessionStorage.setItem(`${PIN_STORAGE_KEY_PREFIX}${slug}`, newPin);
    setPinState(newPin);
  }, [slug]);

  const clearPin = useCallback(() => {
    sessionStorage.removeItem(`${PIN_STORAGE_KEY_PREFIX}${slug}`);
    setPinState('');
    setIsPinAuthenticated(false);
  }, [slug]);

  // Consultar turnos con el PIN
  const fetchAppointments = useCallback(async () => {
    if (!slug || !pin) {
      setAppointments([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getAdminAppointments(slug, {
        date,
        status: statusFilter || undefined,
        pin
      });
      setAppointments(data.appointments || []);
      setIsPinAuthenticated(true);
    } catch (err) {
      if (err.isAuthError) {
        setIsPinAuthenticated(false);
        setError('PIN incorrecto. Ingresa el PIN administrativo del comercio.');
      } else {
        setError(err.message || 'Error al obtener turnos');
      }
    } finally {
      setLoading(false);
    }
  }, [slug, pin, date, statusFilter]);

  useEffect(() => {
    if (pin) {
      fetchAppointments();
    }
  }, [pin, date, statusFilter, fetchAppointments]);

  // Suscribirse a eventos Socket.io para sincronizar la grilla en vivo
  useEffect(() => {
    if (!slug || !isPinAuthenticated) return;

    const socket = getSocket();
    joinBusinessQueue(slug);

    const handleSync = () => {
      fetchAppointments();
    };

    socket.on('queue:updated', handleSync);
    socket.on('appointment:created', handleSync);
    socket.on('appointment:status-changed', handleSync);

    return () => {
      leaveBusinessQueue(slug);
      socket.off('queue:updated', handleSync);
      socket.off('appointment:created', handleSync);
      socket.off('appointment:status-changed', handleSync);
    };
  }, [slug, isPinAuthenticated, fetchAppointments]);

  // Actualizar estado de turno
  const handleUpdateStatus = useCallback(async (appointmentId, newStatus) => {
    if (!pin) return;
    try {
      setActionLoading(true);
      setError(null);
      await updateAppointmentStatus(slug, appointmentId, newStatus, pin);
      setSuccessMessage(`Turno actualizado a ${newStatus}`);
      await fetchAppointments();
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err) {
      setError(err.message || 'Error al actualizar estado del turno');
    } finally {
      setActionLoading(false);
    }
  }, [slug, pin, fetchAppointments]);

  // Llamar al siguiente de la fila
  const handleCallNext = useCallback(async () => {
    if (!pin) return;
    try {
      setActionLoading(true);
      setError(null);
      const result = await callNextInQueue(slug, pin);
      setSuccessMessage(result.message || 'Siguiente turno llamado');
      await fetchAppointments();
      setTimeout(() => setSuccessMessage(null), 4000);
      return result;
    } catch (err) {
      setError(err.message || 'Error al llamar al siguiente turno');
    } finally {
      setActionLoading(false);
    }
  }, [slug, pin, fetchAppointments]);

  return {
    pin,
    savePin,
    clearPin,
    isPinAuthenticated,
    date,
    setDate,
    statusFilter,
    setStatusFilter,
    appointments,
    loading,
    actionLoading,
    error,
    successMessage,
    refetch: fetchAppointments,
    updateStatus: handleUpdateStatus,
    callNext: handleCallNext
  };
}
