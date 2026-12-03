import { Router } from 'express';
import { autenticar, requerirRol } from '../middlewares/auth.js';
import * as c from '../controllers/usuario.controller.js';

const router = Router();

router.use(autenticar);

router.patch('/me', c.actualizarPerfil);
router.put('/me/password', c.cambiarPassword);
router.get('/estudiantes/buscar', requerirRol('estudiante'), c.buscarEstudiantes);

export default router;
