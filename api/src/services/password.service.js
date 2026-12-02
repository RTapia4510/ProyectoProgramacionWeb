// Cifrado de contraseñas con scrypt (módulo nativo `crypto`; no requiere dependencias adicionales).
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const cifrarPassword = (plano) => {
  const sal = randomBytes(16).toString('hex');
  return `${sal}:${scryptSync(plano, sal, 64).toString('hex')}`;
};

export const verificarPassword = (plano, guardado) => {
  if (typeof plano !== 'string' || typeof guardado !== 'string' || !guardado.includes(':')) return false;
  const [sal, hash] = guardado.split(':');
  const esperado = Buffer.from(hash, 'hex');
  const calculado = scryptSync(plano, sal, esperado.length);
  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
};
