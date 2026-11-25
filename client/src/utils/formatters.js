/**
 * Mapeo de estados de turno a etiquetas legibles en español, colores y descripciones
 */
export const STATUS_CONFIG = {
  RESERVED: {
    label: 'Reservado',
    color: 'sky',
    badgeClass: 'bg-sky-500/15 text-sky-400 border border-sky-500/30',
    dotClass: 'bg-sky-400',
    description: 'Turno confirmado. Pendiente de check-in al llegar al local.'
  },
  WAITING: {
    label: 'En espera',
    color: 'amber',
    badgeClass: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
    dotClass: 'bg-amber-400',
    description: 'Check-in realizado. Esperando tu llamado en la fila virtual.'
  },
  IN_PROGRESS: {
    label: 'En atención',
    color: 'blue',
    badgeClass: 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm shadow-blue-500/20',
    dotClass: 'bg-blue-400 animate-pulse',
    description: '¡Es tu turno! Siendo atendido actualmente.'
  },
  COMPLETED: {
    label: 'Completado',
    color: 'emerald',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
    dotClass: 'bg-emerald-400',
    description: 'Atención finalizada con éxito.'
  },
  CANCELLED: {
    label: 'Cancelado',
    color: 'rose',
    badgeClass: 'bg-rose-500/15 text-rose-400 border border-rose-500/30',
    dotClass: 'bg-rose-400',
    description: 'Turno cancelado.'
  },
  NO_SHOW: {
    label: 'No asistió',
    color: 'slate',
    badgeClass: 'bg-slate-700/40 text-slate-400 border border-slate-600/40',
    dotClass: 'bg-slate-500',
    description: 'El cliente no se presentó a su turno.'
  }
};

/**
 * Formatea un monto numérico a formato moneda ARS (ej: $ 6.000)
 * @param {number} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  if (typeof amount !== 'number') return '$0';
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  }).format(amount);
}

/**
 * Formatea una duración en minutos (ej: 30 min, 1 h 15 min)
 * @param {number} minutes
 * @returns {string}
 */
export function formatDuration(minutes) {
  if (!minutes && minutes !== 0) return '';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) return `${hours} h`;
  return `${hours} h ${remainingMinutes} min`;
}

/**
 * Formatea una fecha 'YYYY-MM-DD' a formato legible en español
 * @param {string} dateString
 * @returns {string}
 */
export function formatDate(dateString) {
  if (!dateString) return '';
  // Separar año, mes y día para evitar desfases de zona horaria con Date parse
  const parts = dateString.split('-');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const date = new Date(year, month, day);
    return new Intl.DateTimeFormat('es-AR', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  }
  return dateString;
}

/**
 * Obtiene la fecha actual en formato local 'YYYY-MM-DD'
 * @returns {string}
 */
export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
