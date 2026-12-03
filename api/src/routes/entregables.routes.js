// HU04 - Rutas del plan de entregables
import { Router } from 'express';

import {
  listarEntregables,
  crearEntregable,
  actualizarEntregable,
  eliminarEntregable
} from '../controllers/entregables.controller.js';

const router = Router();

// Consultar entregables de un trabajo
router.get('/trabajos/:trabajoId/entregables', listarEntregables);

// Crear entregable
router.post('/trabajos/:trabajoId/entregables', crearEntregable);

// Actualizar entregable
router.put('/entregables/:id', actualizarEntregable);

// Eliminar entregable
router.delete('/entregables/:id', eliminarEntregable);

export default router;
