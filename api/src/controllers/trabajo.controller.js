import * as trabajos from '../services/trabajo.service.js';
import * as asesoria from '../services/asesoria.service.js';
import * as plan from '../services/entregable.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { responder } from './respuesta.js';

export const crear = asyncHandler(async (req, res) => responder(res, await trabajos.crearTrabajo(req.usuario, req.body), 201));
export const actualizar = asyncHandler(async (req, res) => responder(res, await trabajos.actualizarTrabajo(req.usuario, req.params.id, req.body)));
export const cambiarEstado = asyncHandler(async (req, res) => responder(res, await trabajos.cambiarEstado(req.usuario, req.params.id, req.body)));
export const agregarIntegrante = asyncHandler(async (req, res) => responder(res, await trabajos.agregarIntegrante(req.usuario, req.params.id, req.body), 201));
export const retirarIntegrante = asyncHandler(async (req, res) => responder(res, await trabajos.retirarIntegrante(req.usuario, req.params.id, req.params.usuarioId)));
export const cambiarResponsable = asyncHandler(async (req, res) => responder(res, await trabajos.cambiarResponsable(req.usuario, req.params.id, req.body)));
export const guardarBorrador = asyncHandler(async (req, res) => responder(res, await trabajos.guardarBorrador(req.usuario, req.body)));
export const listar = asyncHandler(async (req, res) => responder(res, await trabajos.listarTrabajos(req.query)));
export const obtener = asyncHandler(async (req, res) => responder(res, await trabajos.obtenerTrabajo(req.usuario, req.params.id)));
export const terminarAsesoria = asyncHandler(async (req, res) => responder(res, await asesoria.terminarAsesoria(req.usuario, req.params.id, req.body)));

// Plan de entregables del trabajo
export const obtenerPlan = asyncHandler(async (req, res) => responder(res, await plan.obtenerPlan(req.usuario, req.params.id)));
export const agregarEntregable = asyncHandler(async (req, res) => responder(res, await plan.agregarEntregable(req.usuario, req.params.id, req.body), 201));
export const aplicarPlantilla = asyncHandler(async (req, res) => responder(res, await plan.aplicarPlantilla(req.usuario, req.params.id), 201));
