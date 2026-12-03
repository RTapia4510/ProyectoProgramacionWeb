import * as auth from '../services/auth.service.js';
import { vistaPropia } from '../services/usuario.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

// Inicio de sesión: valida credenciales y crea una sesión.
export const login = asyncHandler(async (req, res) => {
  const resultado = await auth.iniciarSesion(req.body);

  // Regenera la sesión para evitar reutilizar un identificador anterior.
  await new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) reject(error);
      else resolve();
    });
  });

  // Guarda los datos necesarios para identificar al usuario.
  req.session.usuarioId = resultado.user.id;
  req.session.rol = resultado.user.rol;

  // Asegura que la sesión se guarde antes de responder.
  await new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) reject(error);
      else resolve();
    });
  });

  responder(res, resultado);
});

// Cierre de sesión: destruye la sesión del servidor.
export const logout = asyncHandler(async (req, res) => {
  await new Promise((resolve, reject) => {
    req.session.destroy((error) => {
      if (error) reject(error);
      else resolve();
    });
  });

  res.clearCookie('sid');
  responder(res, { mensaje: 'Sesión cerrada correctamente.' });
});

export const registroEstudiante = asyncHandler(async (req, res) =>
  responder(res, await auth.registrarEstudiante(req.body), 201)
);

export const registroAsesor = asyncHandler(async (req, res) =>
  responder(res, await auth.registrarAsesor(req.body), 201)
);

export const solicitarRecuperacion = asyncHandler(async (req, res) =>
  responder(res, await auth.solicitarRecuperacion(req.body))
);

export const restablecerPassword = asyncHandler(async (req, res) =>
  responder(res, await auth.restablecerPassword(req.body))
);

export const consultarInvitacion = asyncHandler(async (req, res) =>
  responder(res, await auth.consultarInvitacion(req.params.token))
);

export const registroCoordinador = asyncHandler(async (req, res) =>
  responder(res, await auth.registrarCoordinador(req.params.token, req.body), 201)
);

export const yo = asyncHandler(async (req, res) =>
  responder(res, { user: await vistaPropia(req.usuario) })
);
