import { reiniciarDatosDemo } from '../services/dev.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

export const reiniciar = asyncHandler(async (_req, res) => responder(res, await reiniciarDatosDemo()));
