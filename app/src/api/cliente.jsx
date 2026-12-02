// Cliente HTTP único de la aplicación: agrega el token, normaliza la respuesta y nunca lanza excepciones.
// Toda respuesta tiene la forma { ok, status, ...datos } o { ok: false, status, error, ...extra }.
const BASE = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:3000/api';
const CLAVE_TOKEN = 'tfc-token';

let token = null;
try { token = localStorage.getItem(CLAVE_TOKEN); } catch { /* sin almacenamiento */ }

export const obtenerToken = () => token;
export const fijarToken = (nuevo) => {
  token = nuevo || null;
  try { if (token) localStorage.setItem(CLAVE_TOKEN, token); else localStorage.removeItem(CLAVE_TOKEN); } catch { /* sin almacenamiento */ }
};

async function peticion(metodo, ruta, cuerpo) {
  try {
    const respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
    let datos = {};
    try { datos = await respuesta.json(); } catch { /* respuesta sin cuerpo */ }
    if (!respuesta.ok) return { ...datos, ok: false, status: respuesta.status, error: datos.error || `Error ${respuesta.status}` };
    return { ...datos, ok: true, status: respuesta.status };
  } catch {
    return { ok: false, status: 0, error: 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.' };
  }
}

export const api = {
  get: (ruta) => peticion('GET', ruta),
  post: (ruta, cuerpo = {}) => peticion('POST', ruta, cuerpo),
  put: (ruta, cuerpo = {}) => peticion('PUT', ruta, cuerpo),
  patch: (ruta, cuerpo = {}) => peticion('PATCH', ruta, cuerpo),
  delete: (ruta) => peticion('DELETE', ruta),
};
