import { useState, useEffect, useCallback } from 'react';
import { getBusiness } from '../services/api.js';

/**
 * Hook para cargar la información del comercio y sus servicios
 * @param {string} slug
 */
export function useBusiness(slug) {
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBusiness = useCallback(async () => {
    if (!slug) {
      setBusiness(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await getBusiness(slug);
      setBusiness(data);
    } catch (err) {
      setError(err.message || 'No se pudo cargar la información del comercio');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchBusiness();
  }, [fetchBusiness]);

  return {
    business,
    services: business?.services || [],
    operatingHours: business?.operatingHours || [],
    loading,
    error,
    refetch: fetchBusiness
  };
}
