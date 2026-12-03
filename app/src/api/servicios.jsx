// Endpoints de la API REST agrupados por recurso. Los componentes nunca arman URLs: usan estas funciones desde los Context.
import { api } from './cliente.jsx';

export const authApi = {
  login: (datos) => api.post('/auth/login', datos),
  logout: () => api.post('/auth/logout'),
  yo: () => api.get('/auth/me'),
  registrarEstudiante: (datos) => api.post('/auth/registro/estudiante', datos),
  registrarAsesor: (datos) => api.post('/auth/registro/asesor', datos),
  solicitarRecuperacion: (email) => api.post('/auth/recuperacion/solicitar', { email }),
  restablecerPassword: (token, password) => api.post('/auth/recuperacion/restablecer', { token, password }),
  consultarInvitacion: (token) => api.get(`/auth/invitaciones/${token}`),
  registrarCoordinador: (token, password) => api.post(`/auth/registro/coordinador/${token}`, { password }),
};

export const snapshotApi = { obtener: () => api.get('/snapshot') };

export const usuariosApi = {
  actualizarPerfil: (datos) => api.patch('/usuarios/me', datos),
  cambiarPassword: (datos) => api.put('/usuarios/me/password', datos),
  buscarEstudiantes: (q) => api.get(`/usuarios/estudiantes/buscar?q=${encodeURIComponent(q)}`),
};

export const asesoresApi = {
  listar: () => api.get('/asesores'),
  obtener: (id) => api.get(`/asesores/${id}`),
  actualizarFicha: (datos) => api.put('/asesores/me', datos),
};

export const trabajosApi = {
  crear: (datos) => api.post('/trabajos', datos),
  actualizar: (id, datos) => api.put(`/trabajos/${id}`, datos),
  guardarBorrador: (datos) => api.put('/trabajos/borrador', datos),
  cambiarEstado: (id, datos) => api.patch(`/trabajos/${id}/estado`, datos),
  agregarIntegrante: (id, datos) => api.post(`/trabajos/${id}/integrantes`, datos),
  retirarIntegrante: (id, usuarioId) => api.delete(`/trabajos/${id}/integrantes/${usuarioId}`),
  cambiarResponsable: (id, datos) => api.patch(`/trabajos/${id}/responsable`, datos),
  terminarAsesoria: (id, datos) => api.post(`/trabajos/${id}/terminar-asesoria`, datos),
};

export const solicitudesApi = {
  crear: (datos) => api.post('/solicitudes', datos),
  retirar: (id) => api.patch(`/solicitudes/${id}/retirar`),
  aceptar: (id) => api.patch(`/solicitudes/${id}/aceptar`),
  rechazar: (id, datos) => api.patch(`/solicitudes/${id}/rechazar`, datos),
};

export const entregablesApi = {
  agregar: (trabajoId, datos) => api.post(`/trabajos/${trabajoId}/entregables`, datos),
  plantilla: (trabajoId) => api.post(`/trabajos/${trabajoId}/entregables/plantilla`),
  actualizar: (id, datos) => api.put(`/entregables/${id}`, datos),
  eliminar: (id) => api.delete(`/entregables/${id}`),
  registrarAvance: (id, datos) => api.post(`/entregables/${id}/avances`, datos),
};

export const avancesApi = {
  revisar: (id, datos) => api.patch(`/avances/${id}/revision`, datos),
  comentar: (id, datos) => api.post(`/avances/${id}/comentarios`, datos),
};

export const sustentacionesApi = {
  programar: (datos) => api.post('/sustentaciones', datos),
  reprogramar: (id, datos) => api.put(`/sustentaciones/${id}/reprogramar`, datos),
  fijarJurado: (id, datos) => api.put(`/sustentaciones/${id}/jurado`, datos),
  registrarActa: (id, datos) => api.put(`/sustentaciones/${id}/acta`, datos),
};

export const adminApi = {
  bloquear: (id, datos) => api.post(`/admin/usuarios/${id}/bloquear`, datos),
  desbloquear: (id) => api.post(`/admin/usuarios/${id}/desbloquear`),
  validarAsesor: (id, datos) => api.post(`/admin/asesores/${id}/validar`, datos),
  rechazarAsesor: (id) => api.delete(`/admin/asesores/${id}/solicitud`),
  actualizarCupo: (id, datos) => api.patch(`/admin/asesores/${id}/cupo`, datos),
  invitar: (datos) => api.post('/admin/invitaciones', datos),
  cancelarInvitacion: (id) => api.delete(`/admin/invitaciones/${id}`),
};

export const devApi = { reiniciar: () => api.post('/dev/reiniciar') };
