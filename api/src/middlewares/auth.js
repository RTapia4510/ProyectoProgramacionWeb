// Autenticación por token Bearer y autorización por rol.
import { verificarToken } from '../services/token.service.js';
import usuarioRepo from '../repositories/usuario.repository.js';
import { noAutenticado, prohibido } from '../utils/errores.js';

// Sin Authorization: continúa como visitante. Con un token presente, debe ser válido (si no, 401) para adjuntar req.usuario.
export const autenticarOpcional = async (req, _res, next) => {
  try {
    const cab = req.headers.authorization || '';
    if (cab.startsWith('Bearer ')) {
      const payload = verificarToken(cab.slice(7));
      const u = payload ? await usuarioRepo.findOne(payload.sub) : null;
      if (!u || u.estado !== 'activo') return next(noAutenticado());
      req.usuario = u;
    }
    return next();
  } catch (e) { return next(e); }
};

export const autenticar = (req, res, next) =>
  autenticarOpcional(req, res, (err) => {
    if (err) return next(err);
    if (!req.usuario) return next(noAutenticado());
    return next();
  });

export const requerirRol = (...roles) => (req, _res, next) =>
  (roles.includes(req.usuario.rol) ? next() : next(prohibido(`Esta acción es exclusiva del rol ${roles.join(' o ')}.`)));
