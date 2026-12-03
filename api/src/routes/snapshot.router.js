import { Router } from 'express';
import * as c from '../controllers/snapshot.controller.js';
import { autenticarOpcional } from '../middlewares/auth.js';

const router = Router();
router.get('/', autenticarOpcional, c.obtener);

export default router;

