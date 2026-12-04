// HU04 - Servicio API de entregables y avances

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
).replace(/\/$/, '');

const request = async (ruta, metodo = 'GET', datos) => {
  try {
    const respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      ...(datos !== undefined
        ? { body: JSON.stringify(datos) }
        : {})
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      return {
        ok: false,
        error: resultado.error || 'Error en la operación'
      };
    }

    return {
      ok: true,
      data: resultado
    };

  } catch (error) {
    return {
      ok: false,
      error: 'No se pudo conectar con el servidor'
    };
  }
};

export const listarEntregables = (trabajoId) =>
  request(`/trabajos/${trabajoId}/entregables`);

export const crearEntregable = (trabajoId, datos) =>
  request(`/trabajos/${trabajoId}/entregables`, 'POST', datos);

export const actualizarEntregable = (id, datos) =>
  request(`/entregables/${id}`, 'PUT', datos);

export const eliminarEntregable = (id) =>
  request(`/entregables/${id}`, 'DELETE');

export const aplicarPlantilla = (trabajoId) =>
  request(`/trabajos/${trabajoId}/plantilla`, 'POST');

export const registrarAvance = (entregableId, datos) =>
  request(`/entregables/${entregableId}/avances`, 'POST', datos);
