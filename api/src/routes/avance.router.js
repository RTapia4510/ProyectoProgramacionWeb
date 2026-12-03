import { autenticar } from '../middlewares/auth.js';
import { Router } from 'express';
import * as c from '../controllers/avance.controller.js';

const router = Router();

router.use(autenticar);

router.patch('/:id/revision', c.revisar);
router.post('/:id/comentarios', c.comentar);

export default router;

