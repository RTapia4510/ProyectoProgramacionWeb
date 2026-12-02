import { Router } from 'express';
import * as c from '../controllers/trabajo.controller.js';
import { autenticar, requerirRol } from '../middlewares/auth.js';

const router = Router();
router.use(autenticar);

router.get('/', requerirRol('admin'), c.listar);
router.post('/', requerirRol('estudiante'), c.crear);
router.put('/borrador', requerirRol('estudiante'), c.guardarBorrador); // antes de '/:id'
router.get('/:id', c.obtener);
router.put('/:id', requerirRol('estudiante'), c.actualizar);
router.patch('/:id/estado', requerirRol('estudiante'), c.cambiarEstado);
router.post('/:id/integrantes', requerirRol('estudiante'), c.agregarIntegrante);
router.delete('/:id/integrantes/:usuarioId', requerirRol('estudiante'), c.retirarIntegrante);
router.patch('/:id/responsable', requerirRol('estudiante'), c.cambiarResponsable);
router.post('/:id/terminar-asesoria', requerirRol('asesor'), c.terminarAsesoria);

// Plan de entregables del trabajo
router.get('/:id/entregables', c.obtenerPlan);
router.post('/:id/entregables/plantilla', requerirRol('asesor'), c.aplicarPlantilla);
router.post('/:id/entregables', requerirRol('asesor'), c.agregarEntregable);
export default router;
