// Fecha "hoy" del sistema: la fija el servidor (fijarHoy) al cargar los datos; mientras tanto usa el valor de ejemplo.
export let HOY = '2026-09-06';
export const fijarHoy = (fecha) => { if (typeof fecha === 'string' && fecha) HOY = fecha; };
const P = (s) => new Date(s + 'T00:00:00Z');
export const addDays = (s, n) => {
  const d = P(s);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const diffDays = (a, b) => Math.round((P(a) - P(b)) / 864e5);
export const fmt = (s) => (s ? s.split('-').reverse().join('/') : '—');
export const cap = (s) => (s > HOY ? HOY : s);
