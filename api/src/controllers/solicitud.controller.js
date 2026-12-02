import * as asesoria from '../services/asesoria.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

export const crear = asyncHandler(async (req, res) => responder(res, await asesoria.solicitarAsesoria(req.usuario, req.body), 201));
export const retirar = asyncHandler(async (req, res) => responder(res, await asesoria.retirarSolicitud(req.usuario, req.params.id)));
export const aceptar = asyncHandler(async (req, res) => responder(res, await asesoria.aceptarSolicitud(req.usuario, req.params.id)));
export const rechazar = asyncHandler(async (req, res) => responder(res, await asesoria.rechazarSolicitud(req.usuario, req.params.id, req.body)));
