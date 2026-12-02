// Fechas en formato ISO (YYYY-MM-DD), igual que las columnas DATEONLY de Sequelize.
export const hoy = () => process.env.FECHA_SISTEMA || new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
const utc = (iso) => new Date(`${iso}T00:00:00Z`);
export const sumarDias = (iso, n) => { const d = utc(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const diferenciaDias = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);
export const esFechaIso = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s).getTime());
