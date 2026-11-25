import { API_BASE_URL, ApiError } from './api.js';

// ==========================================
// Cliente base reutilizado de api.js
// ==========================================
async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  try {
    const response = await fetch(url, { ...options, headers });
    const contentType = response.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
      const errorMessage = data?.error || data?.message || `Error del servidor (${response.status})`;
      throw new ApiError(response.status, errorMessage, data);
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(0, 'No se pudo conectar con el servidor de TurnoFlow. Verifica tu conexión.');
  }
}

// ==========================================
// Servicios de la Plataforma (clave maestra)
// ==========================================

export async function listAllBusinesses(groupKey) {
  const query = groupKey ? `?groupKey=${encodeURIComponent(groupKey)}` : '';
  return request(`/api/businesses${query}`);
}

export async function createBusiness(businessData, platformKey) {
  return request('/api/businesses', {
    method: 'POST',
    headers: { 'x-platform-key': platformKey },
    body: JSON.stringify(businessData)
  });
}
