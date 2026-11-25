import crypto from 'crypto';

const SCRYPT_PREFIX = 'scrypt';
const SALT_BYTES = 16;
const KEY_LENGTH = 64;

/**
 * Hashea un PIN usando crypto.scryptSync con un salt aleatorio de 16 bytes.
 * Formato retornado: scrypt:<saltHex>:<hashHex>
 * @param {string} pin
 * @returns {string}
 */
export function hashPin(pin) {
  if (typeof pin !== 'string' || pin.length === 0) {
    throw new Error('El PIN debe ser un string no vacío');
  }
  const salt = crypto.randomBytes(SALT_BYTES).toString('hex');
  const derivedKey = crypto.scryptSync(pin, salt, KEY_LENGTH).toString('hex');
  return `${SCRYPT_PREFIX}:${salt}:${derivedKey}`;
}

/**
 * Indica si un PIN almacenado ya posee formato scrypt hasheado.
 * @param {string} storedPin
 * @returns {boolean}
 */
export function isHashedPin(storedPin) {
  if (typeof storedPin !== 'string') return false;
  const parts = storedPin.split(':');
  return parts.length === 3 && parts[0] === SCRYPT_PREFIX && parts[1].length > 0 && parts[2].length > 0;
}

/**
 * Comparación en tiempo constante usando SHA-256 + timingSafeEqual.
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function timingSafeStringEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Verifica un PIN ingresado contra el valor almacenado en BD.
 * Soporta migración transparente desde PINs heredados en texto plano.
 * @param {string} inputPin
 * @param {string} storedPin
 * @returns {{ valid: boolean, needsRehash: boolean }}
 */
export function verifyPin(inputPin, storedPin) {
  if (typeof inputPin !== 'string' || typeof storedPin !== 'string' || !inputPin || !storedPin) {
    return { valid: false, needsRehash: false };
  }

  if (isHashedPin(storedPin)) {
    const [, salt, hashHex] = storedPin.split(':');
    const expectedBuffer = Buffer.from(hashHex, 'hex');
    const actualBuffer = crypto.scryptSync(inputPin, salt, KEY_LENGTH);

    if (expectedBuffer.length !== actualBuffer.length) {
      return { valid: false, needsRehash: false };
    }

    const valid = crypto.timingSafeEqual(expectedBuffer, actualBuffer);
    return { valid, needsRehash: false };
  }

  // Migración transparente para PINs legacy aún no hasheados
  const valid = timingSafeStringEqual(inputPin, storedPin);
  return { valid, needsRehash: valid };
}
