import { autenticar, autenticarOpcional, requerirRol } from '../middlewares/auth.js';
import { Router } from 'express';
import * as c from '../controllers/asesor.controller.js';

const router = Router();

router.get('/', autenticarOpcional, c.listar);
router.get('/:id', autenticarOpcional, c.obtener);
router.put('/me', autenticar, requerirRol('asesor'), c.actualizarFicha);

export default router;