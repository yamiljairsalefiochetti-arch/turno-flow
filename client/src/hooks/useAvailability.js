import { useState, useEffect, useCallback } from 'react';
import { getAvailability } from '../services/api.js';

/**
 * Hook para consultar y actualizar la disponibilidad dinámica de slots
 * @param {string} slug
 * @param {string} date 'YYYY-MM-DD'
 * @param {string} serviceId
 */
export function useAvailability(slug, date, serviceId) {
  const [slots, setSlots] = useState([]);
  const [closedMessage, setClosedMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchSlots = useCallback(async () => {
    if (!slug || !date || !serviceId) {
      setSlots([]);
      setClosedMessage(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getAvailability(slug, { date, serviceId });
      setSlots(data.availableSlots || []);
      setClosedMessage(data.message || null);
    } catch (err) {
      setError(err.message || 'Error al consultar disponibilidad horaria');
      setSlots([]);
    } finally {
      setLoading(false);
    }
  }, [slug, date, serviceId]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  return {
    slots,
    closedMessage,
    loading,
    error,
    refreshSlots: fetchSlots
  };
}
