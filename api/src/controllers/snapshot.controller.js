import { construirSnapshot } from '../services/snapshot.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

export const obtener = asyncHandler(async (req, res) => responder(res, await construirSnapshot(req.usuario)));
