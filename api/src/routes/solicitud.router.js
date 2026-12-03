import { autenticar , requerirRol } from '../middlewares/auth.js';
import { Router } from 'express';
import * as c from '../controllers/solicitud.controller.js';

const router = Router();

router.use(autenticar);

router.post('/', requerirRol('estudiante'), c.crear);
router.patch('/:id/retirar', requerirRol('estudiante'), c.retirar);
router.patch('/:id/aceptar', requerirRol('asesor'), c.aceptar);
router.patch('/:id/rechazar', requerirRol('asesor'), c.rechazar);

export default router;
