// HU02 - Servicio API de trabajos, integrantes y borradores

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
      ...(datos !== undefined ? { body: JSON.stringify(datos) } : {})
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

export const listarTrabajos = (usuarioId, estado = 'todos') => {
  const params = new URLSearchParams({ usuarioId, estado });
  return request(`/trabajos?${params.toString()}`);
};

export const obtenerTrabajo = (id) =>
  request(`/trabajos/${id}`);

export const crearTrabajo = (datos) =>
  request('/trabajos', 'POST', datos);

export const actualizarTrabajo = (id, datos) =>
  request(`/trabajos/${id}`, 'PUT', datos);

export const cambiarEstadoTrabajo = (id, estado, motivoEstado) =>
  request(`/trabajos/${id}/estado`, 'PATCH', { estado, motivoEstado });

export const agregarIntegrante = (trabajoId, usuarioId) =>
  request(`/trabajos/${trabajoId}/integrantes`, 'POST', { usuarioId });

export const cambiarResponsable = (trabajoId, usuarioId) =>
  request(`/trabajos/${trabajoId}/responsable/${usuarioId}`, 'PATCH');

export const retirarIntegrante = (trabajoId, usuarioId) =>
  request(`/trabajos/${trabajoId}/integrantes/${usuarioId}`, 'DELETE');

export const obtenerBorrador = (usuarioId) =>
  request(`/borradores/${usuarioId}`);

export const guardarBorrador = (usuarioId, datos) =>
  request(`/borradores/${usuarioId}`, 'PUT', datos);

export const eliminarBorrador = (usuarioId) =>
  request(`/borradores/${usuarioId}`, 'DELETE');