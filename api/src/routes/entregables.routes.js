// HU04 - Rutas del plan de entregables y avances
import { Router } from 'express';

import {
  listarEntregables,
  crearEntregable,
  actualizarEntregable,
  eliminarEntregable
} from '../controllers/entregables.controller.js';

import {
  registrarAvance
} from '../controllers/avances.controller.js';

const router = Router();

// Consultar entregables
router.get('/trabajos/:trabajoId/entregables', listarEntregables);

// Crear entregable
router.post('/trabajos/:trabajoId/entregables', crearEntregable);

// Actualizar entregable
router.put('/entregables/:id', actualizarEntregable);

// Eliminar entregable
router.delete('/entregables/:id', eliminarEntregable);

// Registrar avance
router.post('/entregables/:entregableId/avances', registrarAvance);

export default router;
