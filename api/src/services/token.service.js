// Tokens firmados (HS256, formato JWT) con `crypto`. El secreto viene de la variable de entorno JWT_SECRET.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { LIMITES } from '../config/catalogos.js';

const codificar = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const secreto = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') throw new Error('Falta la variable de entorno JWT_SECRET.');
  return 'secreto-solo-para-desarrollo';
};
const firma = (contenido) => createHmac('sha256', secreto()).update(contenido).digest('base64url');

export const firmarToken = (payload, horas = LIMITES.tokenHoras) => {
  const cuerpo = `${codificar({ alg: 'HS256', typ: 'JWT' })}.${codificar({ ...payload, exp: Math.floor(Date.now() / 1000) + horas * 3600 })}`;
  return `${cuerpo}.${firma(cuerpo)}`;
};

// Devuelve el payload si la firma es válida y no venció; si no, null.
export const verificarToken = (token) => {
  try {
    const [cab, carga, sig] = String(token).split('.');
    if (!cab || !carga || !sig) return null;
    const esperada = Buffer.from(firma(`${cab}.${carga}`));
    const recibida = Buffer.from(sig);
    if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null;
    const payload = JSON.parse(Buffer.from(carga, 'base64url').toString());
    return payload.exp * 1000 > Date.now() ? payload : null;
  } catch {
    return null;
  }
};
