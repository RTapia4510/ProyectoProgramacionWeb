// Tabla de rutas de la API REST (todas cuelgan de /api).
import { Router } from 'express';
import auth from './auth.router.js';
import snapshot from './snapshot.router.js';
import usuarios from './usuario.router.js';
import asesores from './asesor.router.js';
import trabajos from './trabajo.router.js';
import solicitudes from './solicitud.router.js';
import entregables from './entregable.router.js';
import avances from './avance.router.js';
import sustentaciones from './sustentacion.router.js';
import admin from './admin.router.js';
import dev from './dev.router.js';

const router = Router();
router.get('/health', (_req, res) => res.json({ ok: true, servicio: 'tfc-api' }));
router.use('/auth', auth);
router.use('/snapshot', snapshot);
router.use('/usuarios', usuarios);
router.use('/asesores', asesores);
router.use('/trabajos', trabajos);
router.use('/solicitudes', solicitudes);
router.use('/entregables', entregables);
router.use('/avances', avances);
router.use('/sustentaciones', sustentaciones);
router.use('/admin', admin);
router.use('/dev', dev);
export default router;
