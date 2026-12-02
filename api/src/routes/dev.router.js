import { Router } from 'express';
import * as c from '../controllers/dev.controller.js';

const router = Router();
router.post('/reiniciar', c.reiniciar); // el servicio lo rechaza si PERMITIR_REINICIO_DEMO no es "true" o si es producción
export default router;
