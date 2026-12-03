import { autenticar, requerirRol } from '../middlewares/auth.js';
import { Router } from 'express';
import * as c from '../controllers/trabajo.controller.js';

const router = Router();

// Administración
router.get('/', autenticar, requerirRol('admin'), c.listar);

// Registro de trabajos
router.post('/', autenticar, requerirRol('estudiante'), c.crear);
router.put('/borrador', autenticar, requerirRol('estudiante'), c.guardarBorrador);

// Consulta
router.get('/:id', autenticar, c.obtener);

// Modificación del trabajo: estudiante responsable
router.put('/:id', autenticar, requerirRol('estudiante'), c.actualizar);
router.patch('/:id/estado', autenticar, requerirRol('estudiante'), c.cambiarEstado);

// Gestión del equipo: estudiante responsable
router.post('/:id/integrantes', autenticar, requerirRol('estudiante'), c.agregarIntegrante);
router.delete('/:id/integrantes/:usuarioId', autenticar, requerirRol('estudiante'), c.retirarIntegrante);
router.patch('/:id/responsable', autenticar, requerirRol('estudiante'), c.cambiarResponsable);

// Gestión de asesoría
router.post('/:id/terminar-asesoria', autenticar, requerirRol('asesor'), c.terminarAsesoria);

// Plan de entregables
router.get('/:id/entregables', autenticar, c.obtenerPlan);
router.post('/:id/entregables/plantilla', autenticar, requerirRol('asesor'), c.aplicarPlantilla);
router.post('/:id/entregables', autenticar, requerirRol('asesor'), c.agregarEntregable);

export default router;