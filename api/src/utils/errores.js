// Errores HTTP de negocio: el middleware de errores los convierte en respuestas con el código correspondiente.
export class ErrorHttp extends Error {
  constructor(status, mensaje, extra = {}) {
    super(mensaje);
    this.status = status;
    this.extra = extra;
  }
}
export const solicitudInvalida = (mensaje, extra) => new ErrorHttp(400, mensaje, extra); // 400: datos inválidos
export const noAutenticado = (mensaje = 'Sesión no válida o vencida.', extra) => new ErrorHttp(401, mensaje, extra);
export const prohibido = (mensaje = 'No tienes permiso para realizar esta acción.', extra) => new ErrorHttp(403, mensaje, extra);
export const noEncontrado = (mensaje = 'Recurso no encontrado.', extra) => new ErrorHttp(404, mensaje, extra);
export const conflicto = (mensaje, extra) => new ErrorHttp(409, mensaje, extra); // 409: choca con una regla de negocio
export const demasiadosIntentos = (mensaje, extra) => new ErrorHttp(429, mensaje, extra);
