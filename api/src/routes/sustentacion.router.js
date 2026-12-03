import { autenticar, requerirRol } from '../middlewares/auth.js';
import { Router } from 'express';
import * as c from '../controllers/sustentacion.controller.js';

const router = Router();

router.use(autenticar, requerirRol('admin'));

router.get('/', c.listar);
router.post('/', c.programar);
router.put('/:id/reprogramar', c.reprogramar);
router.put('/:id/jurado', c.fijarJurado);
router.put('/:id/acta', c.registrarActa);

export default router;
