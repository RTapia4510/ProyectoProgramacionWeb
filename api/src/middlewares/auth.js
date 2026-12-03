import usuarioRepo from '../repositories/usuario.repository.js';
import { noAutenticado, prohibido } from '../utils/errores.js';

// Autenticación opcional: permite continuar como visitante
// o identifica al usuario mediante la sesión.
export const autenticarOpcional = async (req, _res, next) => {
  try {
    const usuarioId = req.session?.usuarioId;

    // No existe una sesión autenticada: continúa como visitante.
    if (!usuarioId) {
      req.usuario = null;
      return next();
    }

    // Recupera al usuario desde la base de datos.
    const usuario = await usuarioRepo.findOne(usuarioId);

    // La sesión ya no corresponde a un usuario activo.
    if (!usuario || usuario.estado !== 'activo') {
      req.usuario = null;
      return next(noAutenticado());
    }

    req.usuario = usuario;
    return next();

  } catch (error) {
    return next(error);
  }
};

// Autenticación obligatoria.
export const autenticar = (req, res, next) =>
  autenticarOpcional(req, res, (error) => {
    if (error) return next(error);
    if (!req.usuario) return next(noAutenticado());
    return next();
  });

// Autorización según el rol del usuario autenticado.
export const requerirRol = (...roles) => (req, _res, next) => {
  if (!req.usuario) return next(noAutenticado());

  if (!roles.includes(req.usuario.rol)) {
    return next(
      prohibido(`Esta acción es exclusiva del rol ${roles.join(' o ')}.`)
    );
  }

  return next();
};
