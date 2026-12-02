import * as asesoria from '../services/asesoria.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

export const listar = asyncHandler(async (req, res) => responder(res, await asesoria.listarAsesores(!!req.usuario)));
export const obtener = asyncHandler(async (req, res) => responder(res, await asesoria.obtenerAsesor(req.params.id, !!req.usuario)));
export const actualizarFicha = asyncHandler(async (req, res) => responder(res, await asesoria.actualizarFicha(req.usuario, req.body)));
