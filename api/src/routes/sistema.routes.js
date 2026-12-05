import { Router } from 'express';
import { obtenerBootstrap } from '../controllers/bootstrap.controller.js';
import {
  login,
  registrarEstudiante,
  registrarAsesor,
  registrarCoordinador,
  actualizarUsuario,
  eliminarUsuario,
  cambiarPassword,
  recuperarPassword,
} from '../controllers/auth.controller.js';
import {
  crearSolicitud,
  retirarSolicitud,
  resolverSolicitud,
  terminarAsesoria,
  revisarAvance,
  agregarComentario,
  programarSustentacion,
  reprogramarSustentacion,
  asignarJurado,
  registrarActa,
} from '../controllers/seguimiento.controller.js';

const router = Router();

// Carga inicial desde PostgreSQL
router.get('/bootstrap', obtenerBootstrap);

// HU-1 y HU-7 (Cuentas y autenticación)
router.post('/auth/login', login);
router.post('/auth/register/estudiante', registrarEstudiante);
router.post('/auth/register/asesor', registrarAsesor);
router.post('/auth/register/admin', registrarCoordinador);
router.put('/usuarios/:id', actualizarUsuario);
router.delete('/usuarios/:id', eliminarUsuario);
router.patch('/usuarios/:id/password', cambiarPassword);
router.post('/auth/recover', recuperarPassword);

// HU-3 (Asesores y solicitudes)
router.post('/solicitudes', crearSolicitud);
router.patch('/solicitudes/:id/retirar', retirarSolicitud);
router.patch('/solicitudes/:id/resolver', resolverSolicitud);
router.patch('/trabajos/:id/terminar-asesoria', terminarAsesoria);

// HU-5 (Revisión de avances y comentarios)
router.patch('/avances/:id/revisar', revisarAvance);
router.post('/avances/:id/comentarios', agregarComentario);

// HU-6 (Sustentaciones)
router.post('/sustentaciones', programarSustentacion);
router.put('/sustentaciones/:id', reprogramarSustentacion);
router.put('/sustentaciones/:id/jurado', asignarJurado);
router.post('/sustentaciones/:id/acta', registrarActa);

export default router;