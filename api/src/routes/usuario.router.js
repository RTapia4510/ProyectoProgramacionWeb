import { Router } from 'express';
import * as c from '../controllers/usuario.controller.js';
import { autenticar, requerirRol } from '../middlewares/auth.js';

const router = Router();
router.use(autenticar);
router.patch('/me', c.actualizarPerfil);
router.put('/me/password', c.cambiarPassword);
router.get('/estudiantes/buscar', requerirRol('estudiante'), c.buscarEstudiantes);
export default router;
