import { useState, useEffect, useCallback } from 'react';
import { listAllBusinesses } from '../services/platform.js';

/**
 * Hook para cargar todos los comercios registrados en la plataforma.
 * Usado en HomePage para accesos rápidos dinámicos.
 */
export function usePlatformBusinesses() {
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBusinesses = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listAllBusinesses();
      setBusinesses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los comercios');
      setBusinesses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBusinesses();
  }, [fetchBusinesses]);

  return { businesses, loading, error, refetch: fetchBusinesses };
}
