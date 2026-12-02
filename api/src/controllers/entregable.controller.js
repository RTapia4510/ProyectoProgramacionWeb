import * as plan from '../services/entregable.service.js';
import * as avances from '../services/avance.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

export const actualizar = asyncHandler(async (req, res) => responder(res, await plan.actualizarEntregable(req.usuario, req.params.id, req.body)));
export const eliminar = asyncHandler(async (req, res) => responder(res, await plan.eliminarEntregable(req.usuario, req.params.id)));
export const registrarAvance = asyncHandler(async (req, res) => responder(res, await avances.registrarAvance(req.usuario, req.params.id, req.body), 201));
