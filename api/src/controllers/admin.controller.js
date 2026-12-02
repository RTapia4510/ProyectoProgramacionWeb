import * as admin from '../services/admin.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

export const bloquear = asyncHandler(async (req, res) => responder(res, await admin.bloquearUsuario(req.usuario, req.params.id, req.body)));
export const desbloquear = asyncHandler(async (req, res) => responder(res, await admin.desbloquearUsuario(req.params.id)));
export const validarAsesor = asyncHandler(async (req, res) => responder(res, await admin.validarAsesor(req.params.id, req.body)));
export const rechazarAsesor = asyncHandler(async (req, res) => responder(res, await admin.rechazarAsesor(req.params.id)));
export const actualizarCupo = asyncHandler(async (req, res) => responder(res, await admin.actualizarCupo(req.params.id, req.body)));
export const invitar = asyncHandler(async (req, res) => responder(res, await admin.invitarCoordinador(req.body), 201));
export const cancelarInvitacion = asyncHandler(async (req, res) => responder(res, await admin.cancelarInvitacion(req.params.id)));
