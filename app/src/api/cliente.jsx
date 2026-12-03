const BASE = (import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:3005/api';

// Realiza las peticiones HTTP al backend.
async function peticion(metodo, ruta, cuerpo) {
  try {
    const respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });

    let datos = {};

    try {
      datos = await respuesta.json();
    } catch {
      // Respuesta sin cuerpo.
    }

    if (!respuesta.ok) {
      return {
        ...datos,
        ok: false,
        status: respuesta.status,
        error: datos.error || `Error ${respuesta.status}`,
      };
    }

    return {
      ...datos,
      ok: true,
      status: respuesta.status,
    };

  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
    };
  }
}

// Métodos HTTP disponibles para el resto de la aplicación.
export const api = {
  get: (ruta) => peticion('GET', ruta),
  post: (ruta, cuerpo = {}) => peticion('POST', ruta, cuerpo),
  put: (ruta, cuerpo = {}) => peticion('PUT', ruta, cuerpo),
  patch: (ruta, cuerpo = {}) => peticion('PATCH', ruta, cuerpo),
  delete: (ruta) => peticion('DELETE', ruta),
};

