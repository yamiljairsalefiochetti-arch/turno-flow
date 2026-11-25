export const API_BASE_URL = import.meta.env.VITE_API_URL || (
  import.meta.env.DEV ? 'http://localhost:3001' : ''
);

export class ApiError extends Error {
  constructor(status, message, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.isConflict = status === 409;
    this.isAuthError = status === 401 || status === 403;
  }
}

/**
 * Cliente HTTP base para TurnoFlow
 */
async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers
    });

    const contentType = response.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
      const errorMessage = data?.error || data?.message || `Error del servidor (${response.status})`;
      throw new ApiError(response.status, errorMessage, data);
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    // Error de red / backend inaccesible
    throw new ApiError(0, 'No se pudo conectar con el servidor de TurnoFlow. Verifica tu conexión.');
  }
}

// ==========================================
// Servicios Públicos de Cliente
// ==========================================

export async function getBusiness(slug) {
  return request(`/api/b/${encodeURIComponent(slug)}`);
}

export async function getBusinessBranches(slug) {
  return request(`/api/b/${encodeURIComponent(slug)}/branches`);
}

export async function getServices(slug) {
  return request(`/api/b/${encodeURIComponent(slug)}/services`);
}

export async function getAvailability(slug, { date, serviceId }) {
  const query = new URLSearchParams({ date, serviceId }).toString();
  return request(`/api/b/${encodeURIComponent(slug)}/availability?${query}`);
}

export async function createAppointment(slug, appointmentData) {
  return request(`/api/b/${encodeURIComponent(slug)}/appointments`, {
    method: 'POST',
    body: JSON.stringify(appointmentData)
  });
}

export async function getQueue(slug) {
  return request(`/api/b/${encodeURIComponent(slug)}/queue`);
}

export async function getDisplayQueue(slug) {
  return request(`/api/b/${encodeURIComponent(slug)}/display`);
}

export async function getAppointmentById(id) {
  return request(`/api/appointments/${encodeURIComponent(id)}`);
}

export async function checkInAppointment(id) {
  return request(`/api/appointments/${encodeURIComponent(id)}/check-in`, {
    method: 'POST'
  });
}

// ==========================================
// Servicios de Administración de Comercio (/admin)
// ==========================================

export async function getAdminAppointments(slug, { date, status, pin }) {
  const params = new URLSearchParams();
  if (date) params.append('date', date);
  if (status) params.append('status', status);
  const query = params.toString() ? `?${params.toString()}` : '';

  return request(`/api/b/${encodeURIComponent(slug)}/admin/appointments${query}`, {
    headers: {
      'x-admin-pin': pin
    }
  });
}

export async function updateAppointmentStatus(slug, id, status, pin) {
  return request(`/api/b/${encodeURIComponent(slug)}/admin/appointments/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: {
      'x-admin-pin': pin
    },
    body: JSON.stringify({ status })
  });
}

export async function callNextInQueue(slug, pin) {
  return request(`/api/b/${encodeURIComponent(slug)}/admin/queue/next`, {
    method: 'POST',
    headers: {
      'x-admin-pin': pin
    }
  });
}

export async function getAdminSettings(slug, pin) {
  return request(`/api/b/${encodeURIComponent(slug)}/admin/settings`, {
    headers: {
      'x-admin-pin': pin
    }
  });
}

export async function createAdminService(slug, serviceData, pin) {
  return request(`/api/b/${encodeURIComponent(slug)}/admin/services`, {
    method: 'POST',
    headers: {
      'x-admin-pin': pin
    },
    body: JSON.stringify(serviceData)
  });
}

export async function updateAdminService(slug, serviceId, serviceData, pin) {
  return request(`/api/b/${encodeURIComponent(slug)}/admin/services/${encodeURIComponent(serviceId)}`, {
    method: 'PATCH',
    headers: {
      'x-admin-pin': pin
    },
    body: JSON.stringify(serviceData)
  });
}

export async function updateAdminOperatingHours(slug, operatingHours, pin) {
  return request(`/api/b/${encodeURIComponent(slug)}/admin/operating-hours`, {
    method: 'PUT',
    headers: {
      'x-admin-pin': pin
    },
    body: JSON.stringify(operatingHours)
  });
}

export async function updateAdminSettings(slug, settingsData, pin) {
  return request(`/api/b/${encodeURIComponent(slug)}/admin/settings`, {
    method: 'PATCH',
    headers: {
      'x-admin-pin': pin
    },
    body: JSON.stringify(settingsData)
  });
}

export async function updateBusinessProfile(slug, profileData, pin) {
  return request(`/api/b/${encodeURIComponent(slug)}/admin/profile`, {
    method: 'PATCH',
    headers: {
      'x-admin-pin': pin
    },
    body: JSON.stringify(profileData)
  });
}

export async function exportAppointmentsExcel(slug, { from, to, pin }) {
  const params = new URLSearchParams();
  if (from) params.append('from', from);
  if (to) params.append('to', to);
  const query = params.toString() ? `?${params.toString()}` : '';

  const url = `${API_BASE_URL}/api/b/${encodeURIComponent(slug)}/admin/export${query}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'x-admin-pin': pin
    }
  });

  if (!response.ok) {
    let errMessage = 'Error al exportar archivo Excel';
    try {
      const errJson = await response.json();
      errMessage = errJson.error || errJson.message || errMessage;
    } catch (_) {}
    throw new ApiError(response.status, errMessage);
  }

  const blob = await response.blob();
  return blob;
}
