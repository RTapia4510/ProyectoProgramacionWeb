import { Router } from 'express';
import * as c from '../controllers/auth.controller.js';
import { autenticar } from '../middlewares/auth.js';

const router = Router();
router.post('/login', c.login);
router.get('/me', autenticar, c.yo);
router.post('/registro/estudiante', c.registroEstudiante);
router.post('/registro/asesor', c.registroAsesor);
router.post('/recuperacion/solicitar', c.solicitarRecuperacion);
router.post('/recuperacion/restablecer', c.restablecerPassword);
router.get('/invitaciones/:token', c.consultarInvitacion);
router.post('/registro/coordinador/:token', c.registroCoordinador);
export default router;
