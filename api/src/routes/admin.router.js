import { autenticar, requerirRol } from '../middlewares/auth.js';
import { Router } from 'express';
import * as c from '../controllers/admin.controller.js';

const router = Router();

router.use(autenticar, requerirRol('admin'));

router.post('/usuarios/:id/bloquear', c.bloquear);
router.post('/usuarios/:id/desbloquear', c.desbloquear);
router.post('/asesores/:id/validar', c.validarAsesor);
router.delete('/asesores/:id/solicitud', c.rechazarAsesor);
router.patch('/asesores/:id/cupo', c.actualizarCupo);
router.post('/invitaciones', c.invitar);
router.delete('/invitaciones/:id', c.cancelarInvitacion);

export default router;
