import * as avances from '../services/avance.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

export const revisar = asyncHandler(async (req, res) => responder(res, await avances.revisarAvance(req.usuario, req.params.id, req.body)));
export const comentar = asyncHandler(async (req, res) => responder(res, await avances.comentarAvance(req.usuario, req.params.id, req.body), 201));
