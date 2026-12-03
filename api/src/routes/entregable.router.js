import { Router } from 'express';
import { autenticar, requerirRol } from '../middlewares/auth.js';
import * as c from '../controllers/entregable.controller.js';

const router = Router();

router.use(autenticar);

router.put('/:id', requerirRol('asesor'), c.actualizar);
router.delete('/:id', requerirRol('asesor'), c.eliminar);
router.post('/:id/avances', requerirRol('estudiante'), c.registrarAvance);

export default router;
