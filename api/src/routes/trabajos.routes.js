// HU02 - Rutas de registro, gestión de trabajos, equipo y borradores
import { Router } from 'express';
import {
  listarTrabajosEstudiante,
  obtenerTrabajo,
  crearTrabajo,
  actualizarTrabajo,
  cambiarEstadoTrabajo,
  agregarIntegrante,
  cambiarResponsable,
  retirarIntegrante,
  obtenerBorrador,
  guardarBorrador,
  eliminarBorrador
} from '../controllers/trabajos.controller.js';

const router = Router();

// Trabajos (CRUD y cambio de estado)
router.get('/trabajos', listarTrabajosEstudiante);
router.get('/trabajos/:id', obtenerTrabajo);
router.post('/trabajos', crearTrabajo);
router.put('/trabajos/:id', actualizarTrabajo);
router.patch('/trabajos/:id/estado', cambiarEstadoTrabajo);

// Gestión del equipo del trabajo
router.post('/trabajos/:id/integrantes', agregarIntegrante);
router.patch('/trabajos/:id/responsable/:usuarioId', cambiarResponsable);
router.delete('/trabajos/:id/integrantes/:usuarioId', retirarIntegrante);

// Borrador del formulario por estudiante
router.get('/borradores/:usuarioId', obtenerBorrador);
router.put('/borradores/:usuarioId', guardarBorrador);
router.delete('/borradores/:usuarioId', eliminarBorrador);

export default router;