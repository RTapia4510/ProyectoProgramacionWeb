// HU-4 · Plan de entregables: lo define el asesor del trabajo; los pesos deben sumar 100.
import trabajoRepo from '../repositories/trabajo.repository.js';
import entregableRepo from '../repositories/entregable.repository.js';
import avanceRepo from '../repositories/avance.repository.js';
import { entregable as serializar } from './serializadores.service.js';
import { hayAprobado } from './dominio.service.js';
import { FECHAS_PLANTILLA, PLANTILLA, SEMESTRE } from '../config/catalogos.js';
import { obtenerTrabajo } from './trabajo.service.js';
import { actualizarYObtener, requerir } from '../utils/baseDatos.js';
import { conflicto, noEncontrado, prohibido } from '../utils/errores.js';
import { exigir, texto } from '../utils/validar.js';
import { esFechaIso as fechaValida } from '../utils/fechas.js';

async function cargarTrabajoDelAsesor(usuario, trabajoId) {
  const t = await trabajoRepo.findOne(trabajoId);
  if (!t) throw noEncontrado('No encontramos este trabajo.');
  if (t.asesorId !== usuario.id) throw prohibido('Solo el asesor del trabajo puede definir su plan de entregables.');
  if (!['propuesta', 'en_desarrollo'].includes(t.estado)) throw conflicto('El plan de un trabajo cerrado queda en modo lectura.');
  return t;
}

const validarItem = (f) => {
  const e = {};
  if (texto(f.nombre).length < 3) e.nombre = 'Escribe el nombre del entregable';
  if (texto(f.descripcion).length < 10) e.descripcion = 'Describe el entregable (mínimo 10 caracteres)';
  if (!fechaValida(f.fechaLimite)) e.fechaLimite = 'Elige una fecha límite válida';
  else if (f.fechaLimite < SEMESTRE.ini || f.fechaLimite > SEMESTRE.fin) e.fechaLimite = 'Debe caer dentro del semestre 2026-2';
  const peso = Number(f.peso);
  if (!Number.isInteger(peso) || peso < 5 || peso > 40) e.peso = 'El peso debe ser un entero entre 5 y 40';
  exigir(e, 'No se puede guardar el entregable.');
  return { nombre: texto(f.nombre), descripcion: texto(f.descripcion), fechaLimite: f.fechaLimite, peso, obligatorio: f.obligatorio !== false };
};

const sumaPesos = (entregables, excluirId = null) =>
  entregables
    .filter((e) => String(e.id) !== String(excluirId))
    .reduce((s, e) => s + Number(e.peso), 0);

export async function obtenerPlan(usuario, trabajoId) {
  await obtenerTrabajo(usuario, trabajoId); // verifica que el usuario pueda ver este trabajo
  return { entregables: (await entregableRepo.findByTrabajo(trabajoId)).map(serializar) };
}

export async function agregarEntregable(usuario, trabajoId, f) {
  await cargarTrabajoDelAsesor(usuario, trabajoId);
  const datos = validarItem(f);
  const existentes = await entregableRepo.findByTrabajo(trabajoId);
  const suma = sumaPesos(existentes) + datos.peso;
  if (suma > 100) throw conflicto(`Con este peso el plan suma ${suma}`, { suma });
  const orden = requerir(await entregableRepo.maxOrden(trabajoId)) + 1;
  return { entregable: serializar(requerir(await entregableRepo.create({ trabajoId, orden, ...datos }))) };
}

export async function actualizarEntregable(usuario, id, f) {
  const actual = await entregableRepo.findOne(id);
  if (!actual) throw noEncontrado('No encontramos el entregable.');
  await cargarTrabajoDelAsesor(usuario, actual.trabajoId);
  if (hayAprobado(await avanceRepo.findByEntregable(id))) throw conflicto('Un entregable aprobado no puede editarse.');
  const datos = validarItem(f);
  const suma = sumaPesos(await entregableRepo.findByTrabajo(actual.trabajoId), id) + datos.peso;
  if (suma > 100) throw conflicto(`Con este peso el plan suma ${suma}`, { suma });
  return { entregable: serializar(await actualizarYObtener(entregableRepo, id, datos)) };
}

export async function eliminarEntregable(usuario, id) {
  const actual = await entregableRepo.findOne(id);
  if (!actual) throw noEncontrado('No encontramos el entregable.');
  await cargarTrabajoDelAsesor(usuario, actual.trabajoId);
  if ((await avanceRepo.findByEntregable(id)).length) throw conflicto('No se puede eliminar un entregable con avances registrados.');
  requerir(await entregableRepo.remove(id));
  return { mensaje: 'Entregable eliminado.' };
}

// Carga los 5 entregables del ciclo; solo cuando el plan está vacío.
export async function aplicarPlantilla(usuario, trabajoId) {
  await cargarTrabajoDelAsesor(usuario, trabajoId);
  if ((await entregableRepo.findByTrabajo(trabajoId)).length) throw conflicto('La plantilla solo se carga cuando el plan está vacío.');
  const creados = await entregableRepo.createVarios(PLANTILLA.map((p, i) => ({
    trabajoId, orden: i + 1, nombre: p.nombre, descripcion: p.descripcion, fechaLimite: FECHAS_PLANTILLA[i], peso: p.peso, obligatorio: true,
  })));
  requerir(creados);
  return { entregables: creados.map(serializar) };
}
