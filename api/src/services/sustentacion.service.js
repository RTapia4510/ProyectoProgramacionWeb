// HU-6 · Programación de sustentaciones, conformación del jurado y acta (rol administrador).
import { actualizarYObtener, requerir } from '../utils/baseDatos.js';
import trabajoRepo from '../repositories/trabajo.repository.js';
import usuarioRepo from '../repositories/usuario.repository.js';
import sustentacionRepo from '../repositories/sustentacion.repository.js';
import { sustentacion as serializar } from './serializadores.service.js';
import { notaFinal } from './dominio.service.js';
import { CRITERIOS, HORAS, MODALIDADES, RESULTADOS_ACTA, SALAS, VENTANA_SUSTENTACION } from '../config/catalogos.js';
import { conflicto, noEncontrado, solicitudInvalida } from '../utils/errores.js';
import { esFechaIso, hoy } from '../utils/fechas.js';

async function cargar(id) {
  const s = await sustentacionRepo.findOne(id);
  if (!s) throw noEncontrado('No encontramos la sustentación.');
  return s;
}

const validarSlot = ({ fecha, hora, sala, modalidad }) => {
  if (!esFechaIso(fecha)) throw solicitudInvalida('Elige una fecha válida.');
  if (fecha < VENTANA_SUSTENTACION.ini || fecha > VENTANA_SUSTENTACION.fin) throw solicitudInvalida('La fecha debe estar dentro de la ventana de sustentaciones (07/12/2026 – 19/12/2026).');
  if (!HORAS.includes(hora)) throw solicitudInvalida('Elige un bloque horario válido.');
  if (!SALAS.includes(sala)) throw solicitudInvalida('Elige una sala válida.');
  if (!MODALIDADES.includes(modalidad)) throw solicitudInvalida('Elige una modalidad válida.');
};

// Dos alternativas libres el mismo día (priorizando la misma sala).
async function alternativas(fecha, sala, excluirId) {
  const ocupadas = await sustentacionRepo.findDelDia(fecha, excluirId);
  const libres = [];
  [sala, ...SALAS.filter((s) => s !== sala)].forEach((s) => HORAS.forEach((h) => {
    if (libres.length < 2 && !ocupadas.some((o) => o.sala === s && o.hora === h)) libres.push({ sala: s, hora: h, fecha });
  }));
  return libres;
}

async function exigirSalaLibre(datos, excluirId = null) {
  const ocupada = await sustentacionRepo.findOcupacion(datos.fecha, datos.hora, datos.sala, excluirId);
  if (ocupada) throw conflicto('ocupada', { conflicto: { id: ocupada.id, trabajoId: ocupada.trabajoId }, alternativas: await alternativas(datos.fecha, datos.sala, excluirId) });
}

export async function programar({ trabajoId, fecha, hora, sala, modalidad }) {
  const t = await trabajoRepo.findOne(trabajoId);
  if (!t || t.estado !== 'concluido') throw conflicto('Solo los trabajos en estado Concluido pueden programarse.');
  if (await sustentacionRepo.findByTrabajo(trabajoId)) throw conflicto('Este trabajo ya tiene una sustentación.');
  validarSlot({ fecha, hora, sala, modalidad });
  await exigirSalaLibre({ fecha, hora, sala });
  const creada = requerir(await sustentacionRepo.create({ trabajoId, fecha, hora, sala, modalidad, estado: 'programada', programadaEl: hoy() }));
  return { sust: serializar(creada) };
}

export async function reprogramar(id, { fecha, hora, sala, modalidad }) {
  const s = await cargar(id);
  if (s.acta) throw conflicto('La sustentación ya se realizó: no puede reprogramarse.');
  const datos = { fecha, hora, sala, modalidad: modalidad || s.modalidad };
  validarSlot(datos);
  await exigirSalaLibre(datos, id);
  requerir(await sustentacionRepo.update({ ...datos, estado: 'reprogramada' }, id));
  return { sust: serializar(await sustentacionRepo.findOne(id)) };
}

// Jurado: 3 miembros, presidente designado, ≥1 doctor y ≥1 del departamento del trabajo; el asesor no puede integrarlo.
export async function fijarJurado(id, { jurado, presidenteId }) {
  const s = await cargar(id);
  const t = await trabajoRepo.findOne(s.trabajoId);
  if (!Array.isArray(jurado) || new Set(jurado).size !== 3) throw solicitudInvalida('El jurado se compone de 3 miembros distintos.');
  if (jurado.includes(t.asesorId)) throw conflicto('El asesor del trabajo no puede integrar el jurado.');
  if (!presidenteId || !jurado.includes(presidenteId)) throw solicitudInvalida('Designa al presidente del jurado.');
  const miembros = await usuarioRepo.findByIds(jurado);
  if ( miembros.length !== 3 || miembros.some((m) => m.rol !== 'asesor' || m.estado !== 'activo' || !m.asesor )) {throw solicitudInvalida('Todos los miembros deben ser docentes activos y tener un perfil de asesor.');}
  if (!miembros.some((m) => m.asesor.grado === 'Doctor')) {throw conflicto('Al menos un miembro debe tener grado de doctor.');}
  if (!miembros.some((m) => m.asesor.departamento === t.carrera)) {throw conflicto('Al menos un miembro debe pertenecer al departamento del trabajo.');}
  requerir(await sustentacionRepo.updateJurado(id, jurado, presidenteId)); // reemplaza el jurado y fija al presidente en una transacción
  return { sust: serializar(await sustentacionRepo.findOne(id)) };
}

// Acta: el borrador se puede guardar; el acta definitiva solo se registra una vez.
export async function registrarActa(id, { notas, resultado, observaciones, borrador }) {
  const s = await cargar(id);
  if (s.acta) throw conflicto('El acta ya fue registrada y solo la Secretaría Académica puede rectificarla.');
  if (!RESULTADOS_ACTA.includes(resultado)) throw solicitudInvalida('Elige el resultado del acta.');
  const base = { notas: notas || {}, resultado, observaciones: String(observaciones || '').trim(), fecha: hoy() };
  if (borrador) {
    const guardado = { ...base, final: notaFinal(base.notas, CRITERIOS), borrador: true };
    requerir(await sustentacionRepo.update({ actaBorrador: guardado }, id));
    return { sust: serializar(await sustentacionRepo.findOne(id)) };
  }
  if (s.idsJurado().length !== 3) throw conflicto('Conforma el jurado antes de registrar el acta.');
  const invalida = CRITERIOS.some((c) => { const n = Number(base.notas[c.id]); return base.notas[c.id] === '' || base.notas[c.id] === undefined || Number.isNaN(n) || n < 0 || n > 20; });
  if (invalida) throw solicitudInvalida('Ingresa una nota de 0 a 20 en cada criterio.');
  const acta = { ...base, final: notaFinal(base.notas, CRITERIOS), borrador: false };
  requerir(await sustentacionRepo.update({ acta, actaBorrador: null, estado: resultado === 'Desaprobado' ? 'desaprobada' : 'realizada' }, id));
  return { sust: serializar(await sustentacionRepo.findOne(id)) };
}

export async function listarSustentaciones() {
  return { sustentaciones: (await sustentacionRepo.findAll()).map(serializar) };
}
