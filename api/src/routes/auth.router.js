import { Router } from 'express';
import * as c from '../controllers/auth.controller.js';
import { autenticar } from '../middlewares/auth.js';

const router = Router();

// Inicio y cierre de sesión
router.post('/login', c.login);
router.post('/logout', c.logout);

// Consulta de la sesión actual
router.get('/me', autenticar, c.yo);

// Registro de usuarios
router.post('/registro/estudiante', c.registroEstudiante);
router.post('/registro/asesor', c.registroAsesor);

// Recuperación de contraseña
router.post('/recuperacion/solicitar', c.solicitarRecuperacion);
router.post('/recuperacion/restablecer', c.restablecerPassword);

// Invitaciones y registro de coordinadores
router.get('/invitaciones/:token', c.consultarInvitacion);
router.post('/registro/coordinador/:token', c.registroCoordinador);

export default router;
