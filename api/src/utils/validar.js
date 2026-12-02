// Validaciones reutilizables. Las del servidor no confían en las del cliente.
import { solicitudInvalida } from './errores.js';

export const texto = (v) => (typeof v === 'string' ? v.trim() : '');
export const largoEntre = (v, min, max) => { const l = texto(v).length; return l >= min && l <= max; };
export const reglasPassword = (p = '') => [p.length >= 8, /[A-Z]/.test(p), /\d/.test(p)];
export const passwordValida = (p) => typeof p === 'string' && reglasPassword(p).every(Boolean);
export const urlValida = (s) => typeof s === 'string' && /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(s.trim());
export const emailValido = (s) => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

// Lanza 400 con el mapa de errores por campo (el frontend los muestra junto a cada campo).
export const exigir = (errores, mensaje = 'Revisa los campos marcados.') => {
  if (Object.keys(errores).length) throw solicitudInvalida(mensaje, { errors: errores });
};
export const exigirTexto = (valor, min, mensaje) => { if (texto(valor).length < min) throw solicitudInvalida(mensaje); return texto(valor); };
