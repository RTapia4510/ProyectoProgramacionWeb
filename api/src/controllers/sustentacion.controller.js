import * as sustentaciones from '../services/sustentacion.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

export const listar = asyncHandler(async (_req, res) => responder(res, await sustentaciones.listarSustentaciones()));
export const programar = asyncHandler(async (req, res) => responder(res, await sustentaciones.programar(req.body), 201));
export const reprogramar = asyncHandler(async (req, res) => responder(res, await sustentaciones.reprogramar(req.params.id, req.body)));
export const fijarJurado = asyncHandler(async (req, res) => responder(res, await sustentaciones.fijarJurado(req.params.id, req.body)));
export const registrarActa = asyncHandler(async (req, res) => responder(res, await sustentaciones.registrarActa(req.params.id, req.body)));
