// Manejo centralizado de errores y rutas inexistentes.
import { ErrorHttp } from '../utils/errores.js';

export const rutaNoEncontrada = (req, res) => res.status(404).json({ ok: false, error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });

export const manejarErrores = (err, _req, res, _next) => {
  if (err instanceof ErrorHttp) return res.status(err.status).json({ ok: false, error: err.message, ...err.extra });
  if (err?.name === 'SequelizeValidationError' || err?.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({ ok: false, error: err.errors?.map((e) => e.message).join('; ') || 'Los datos no cumplen las restricciones.' });
  }
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ ok: false, error: 'El cuerpo de la petición no es un JSON válido.' });
  console.error(err);
  return res.status(500).json({ ok: false, error: 'Error interno del servidor.' });
};
