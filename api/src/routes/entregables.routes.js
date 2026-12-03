// HU04 - Rutas de entregables, avances y plantilla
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

import {
  aplicarPlantilla
} from '../controllers/plantilla.controller.js';

const router = Router();

// Consultar entregables
router.get('/trabajos/:trabajoId/entregables', listarEntregables);

// Crear entregable
router.post('/trabajos/:trabajoId/entregables', crearEntregable);

// Aplicar plantilla del ciclo
router.post('/trabajos/:trabajoId/plantilla', aplicarPlantilla);

// Actualizar entregable
router.put('/entregables/:id', actualizarEntregable);

// Eliminar entregable
router.delete('/entregables/:id', eliminarEntregable);

// Registrar avance
router.post('/entregables/:entregableId/avances', registrarAvance);

export default router;
