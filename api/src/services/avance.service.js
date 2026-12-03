// HU-4 y HU-5 · Registro de avances (versiones), revisión del asesor y comentarios.
import { actualizarYObtener, requerir } from '../utils/baseDatos.js';
import trabajoRepo from '../repositories/trabajo.repository.js';
import entregableRepo from '../repositories/entregable.repository.js';
import avanceRepo from '../repositories/avance.repository.js';
import comentarioRepo from '../repositories/comentario.repository.js';
import { avance as serializar } from './serializadores.service.js';
import { infoEntregable } from './dominio.service.js';
import { conflicto, noEncontrado, prohibido, solicitudInvalida } from '../utils/errores.js';
import { largoEntre, texto, urlValida } from '../utils/validar.js';
import { hoy } from '../utils/fechas.js';

// Entregable con su trabajo y el estado de todos los entregables del plan (para la regla de bloqueo).
async function cargarContexto(entregableId) {
  const entregable = await entregableRepo.findOne(entregableId);
  if (!entregable) throw noEncontrado('No encontramos el entregable.');
  const trabajo = await trabajoRepo.findOne(entregable.trabajoId);
  const plan = await entregableRepo.findByTrabajo(trabajo.id);
  const avances = await avanceRepo.findByEntregables(plan.map((e) => e.id));
  const todos = plan.map((e) => ({ entregable: e, avances: avances.filter((a) => a.entregableId === e.id) }));
  const propio = todos.find((x) => String(x.entregable.id) === String(entregableId));
  if (!propio) throw noEncontrado('No encontramos el entregable en el plan.');
  return { entregable, trabajo, todos, propio };
}

export async function registrarAvance(usuario, entregableId, { enlace, descripcion }) {
  const { entregable, trabajo, todos, propio } = await cargarContexto(entregableId);
  if (!trabajo.idsIntegrantes().includes(usuario.id)) throw prohibido('Solo los integrantes del equipo pueden registrar avances.');
  if (!['propuesta', 'en_desarrollo'].includes(trabajo.estado)) throw conflicto('El trabajo está cerrado: ya no se admiten avances.');
  if (!trabajo.asesorId) throw conflicto('Tu trabajo no tiene asesor: el plan está detenido hasta que otro asesor acepte.');
  const e = {};
  if (!urlValida(enlace)) e.enlace = 'Ingresa un enlace válido que empiece con https://';
  if (!largoEntre(descripcion, 20, 600)) e.descripcion = 'Describe lo entregado (entre 20 y 600 caracteres)';
  if (Object.keys(e).length) throw solicitudInvalida('No se pudo registrar el avance.', { errors: e });

  const info = infoEntregable(propio, todos, hoy());
  if (!info.puedeRegistrar) throw conflicto(info.bloqueado ? 'El informe final se habilita cuando se aprueben los demás entregables.' : 'Este entregable no admite nuevos avances en este momento.');
  const creado = requerir(await avanceRepo.create({
    entregableId, version: info.versiones + 1, enlace: texto(enlace), descripcion: texto(descripcion), fechaEntrega: hoy(),
    estado: 'entregado', retraso: hoy() > entregable.fechaLimite,
  }));
  return { avance: serializar(await avanceRepo.findOne(creado.id)) };
}

// El asesor aprueba u observa un avance en revisión. Observar exige un comentario específico.
export async function revisarAvance(usuario, avanceId, { decision, comentario }) {
  const avance = await avanceRepo.findOne(avanceId);
  if (!avance) throw noEncontrado('No encontramos el avance.');
  const entregable = await entregableRepo.findOne(avance.entregableId);
  const trabajo = await trabajoRepo.findOne(entregable.trabajoId);
  if (trabajo.asesorId !== usuario.id) throw prohibido('Solo el asesor del trabajo puede revisar este avance.');
  if (avance.estado !== 'entregado') throw conflicto('Este avance ya fue revisado.');
  if (!['aprobado', 'observado'].includes(decision)) throw solicitudInvalida('La decisión debe ser «aprobado» u «observado».');
  const nota = texto(comentario);
  if (decision === 'observado' && nota.length < 30) throw solicitudInvalida('Para observar un avance debes indicar qué corregir (mínimo 30 caracteres).');

  // La decisión y el comentario del asesor se guardan juntos (transacción en el repositorio).
  requerir(await avanceRepo.revisar({
    avanceId, decision, fechaRevision: hoy(),
    comentario: nota ? { autorId: usuario.id, rol: 'asesor', texto: nota, fecha: hoy() } : null,
  }));
  return { avance: serializar(await avanceRepo.findOne(avanceId)) };
}

// Comentarios del hilo del avance: equipo (respuestas) y asesor del trabajo.
export async function comentarAvance(usuario, avanceId, { texto: contenido }) {
  const avance = await avanceRepo.findOne(avanceId);
  if (!avance) throw noEncontrado('No encontramos el avance.');
  const entregable = await entregableRepo.findOne(avance.entregableId);
  const trabajo = await trabajoRepo.findOne(entregable.trabajoId);
  const participa = trabajo.idsIntegrantes().includes(usuario.id) || trabajo.asesorId === usuario.id;
  if (!participa) throw prohibido('Solo el equipo y el asesor del trabajo pueden comentar este avance.');
  if (texto(contenido).length < 5) throw solicitudInvalida('El comentario es muy corto.');
  requerir(await comentarioRepo.create({ avanceId, autorId: usuario.id, rol: usuario.rol, texto: texto(contenido), fecha: hoy() }));
  return { avance: serializar(await avanceRepo.findOne(avanceId)) };
}
