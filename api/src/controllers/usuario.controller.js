import * as usuarios from '../services/usuario.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

export const actualizarPerfil = asyncHandler(async (req, res) => responder(res, await usuarios.actualizarPerfil(req.usuario, req.body)));
export const cambiarPassword = asyncHandler(async (req, res) => responder(res, await usuarios.cambiarPassword(req.usuario, req.body)));
export const buscarEstudiantes = asyncHandler(async (req, res) => responder(res, await usuarios.buscarEstudiantes(req.usuario, req.query.q)));
