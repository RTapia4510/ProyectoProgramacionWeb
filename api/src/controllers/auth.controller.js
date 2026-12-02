import * as auth from '../services/auth.service.js';
import { vistaPropia } from '../services/usuario.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

export const login = asyncHandler(async (req, res) => responder(res, await auth.iniciarSesion(req.body)));
export const registroEstudiante = asyncHandler(async (req, res) => responder(res, await auth.registrarEstudiante(req.body), 201));
export const registroAsesor = asyncHandler(async (req, res) => responder(res, await auth.registrarAsesor(req.body), 201));
export const solicitarRecuperacion = asyncHandler(async (req, res) => responder(res, await auth.solicitarRecuperacion(req.body)));
export const restablecerPassword = asyncHandler(async (req, res) => responder(res, await auth.restablecerPassword(req.body)));
export const consultarInvitacion = asyncHandler(async (req, res) => responder(res, await auth.consultarInvitacion(req.params.token)));
export const registroCoordinador = asyncHandler(async (req, res) => responder(res, await auth.registrarCoordinador(req.params.token, req.body), 201));
export const yo = asyncHandler(async (req, res) => responder(res, { user: await vistaPropia(req.usuario) }));
