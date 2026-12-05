import { autenticar, requerirRol } from '../middlewares/auth.js';
import { Router } from 'express';
import * as c from '../controllers/avance.controller.js';

const router = Router();

router.use(autenticar);

router.patch('/:id/revision', requerirRol('asesor'), c.revisar);
router.post('/:id/comentarios', requerirRol('estudiante', 'asesor'), c.comentar);

export default router;

