// Verificación de contraseñas
import { scryptSync } from 'node:crypto';

export const verificarPassword = (plano, guardado) => {
  if (typeof plano !== 'string' || typeof guardado !== 'string' || !guardado.includes(':')) return false;
  const [sal, hash] = guardado.split(':');
  const esperado = Buffer.from(hash, 'hex');
  const calculado = scryptSync(plano, sal, esperado.length);
  return calculado.length === esperado.length;
};
