import { Router } from 'express';
import * as c from '../controllers/asesor.controller.js';
import { autenticar, autenticarOpcional, requerirRol } from '../middlewares/auth.js';

const router = Router();
router.get('/', autenticarOpcional, c.listar); // directorio público
router.put('/me', autenticar, requerirRol('asesor'), c.actualizarFicha); // antes de '/:id' para que "me" no se tome como id
router.get('/:id', autenticarOpcional, c.obtener);
export default router;
