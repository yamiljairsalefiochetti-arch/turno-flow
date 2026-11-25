import { DateTime } from 'luxon';

/**
 * Retorna la fecha y hora actual en la zona horaria del comercio.
 * @param {string} timezone 
 * @returns {DateTime}
 */
export function getNowInTimezone(timezone = 'America/Argentina/Buenos_Aires') {
  return DateTime.now().setZone(timezone);
}

/**
 * Convierte una fecha 'YYYY-MM-DD' y hora 'HH:mm' en la zona horaria del comercio
 * a un objeto Date de JavaScript (UTC).
 * @param {string} dateStr 'YYYY-MM-DD'
 * @param {string} timeStr 'HH:mm'
 * @param {string} timezone
 * @returns {Date}
 */
export function toUtcDate(dateStr, timeStr, timezone = 'America/Argentina/Buenos_Aires') {
  const dt = DateTime.fromFormat(`${dateStr} ${timeStr}`, 'yyyy-MM-dd HH:mm', { zone: timezone });
  if (!dt.isValid) {
    throw new Error(`Fecha u hora inválida: ${dateStr} ${timeStr} en ${timezone}`);
  }
  return dt.toJSDate();
}

/**
 * Convierte un objeto Date (UTC) a formato 'HH:mm' en la zona horaria del comercio.
 * @param {Date} date
 * @param {string} timezone
 * @returns {string}
 */
export function toLocalTimeString(date, timezone = 'America/Argentina/Buenos_Aires') {
  return DateTime.fromJSDate(date).setZone(timezone).toFormat('HH:mm');
}

/**
 * Convierte un objeto Date (UTC) a formato 'YYYY-MM-DD' en la zona horaria del comercio.
 * @param {Date} date
 * @param {string} timezone
 * @returns {string}
 */
export function toLocalDateString(date, timezone = 'America/Argentina/Buenos_Aires') {
  return DateTime.fromJSDate(date).setZone(timezone).toFormat('yyyy-MM-dd');
}

/**
 * Obtiene el día de la semana (0 = Domingo, 1 = Lunes, ..., 6 = Sábado)
 * para una fecha 'YYYY-MM-DD' en la zona horaria indicada.
 * @param {string} dateStr 'YYYY-MM-DD'
 * @param {string} timezone
 * @returns {number}
 */
export function getDayOfWeek(dateStr, timezone = 'America/Argentina/Buenos_Aires') {
  const dt = DateTime.fromISO(dateStr, { zone: timezone });
  // Luxon: 1 = Lunes, 7 = Domingo. Convertimos a 0 = Domingo, 1 = Lunes ... 6 = Sábado
  return dt.weekday % 7;
}

/**
 * Determina si un horario específico (fecha + hora) ya ocurrió en la zona horaria del comercio.
 * @param {string} dateStr 'YYYY-MM-DD'
 * @param {string} timeStr 'HH:mm'
 * @param {string} timezone
 * @returns {boolean}
 */
export function isSlotInPast(dateStr, timeStr, timezone = 'America/Argentina/Buenos_Aires') {
  const slotDt = DateTime.fromFormat(`${dateStr} ${timeStr}`, 'yyyy-MM-dd HH:mm', { zone: timezone });
  const now = DateTime.now().setZone(timezone);
  return slotDt <= now;
}

/**
 * Convierte minutos desde las 00:00 a string 'HH:mm'
 * @param {number} totalMinutes
 * @returns {string}
 */
export function minutesToTimeString(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/**
 * Convierte un string 'HH:mm' a minutos totales desde las 00:00.
 * @param {string} timeStr
 * @returns {number}
 */
export function timeStringToMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}
