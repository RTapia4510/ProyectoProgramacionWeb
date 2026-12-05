// Asesores y asignación: directorio, ficha del asesor, solicitudes de asesoría y término de la asesoría.
import { actualizarYObtener, requerir } from '../utils/baseDatos.js';
import { Asesor } from '../models/relaciones.js';
import usuarioRepo from '../repositories/usuario.repository.js';
import trabajoRepo from '../repositories/trabajo.repository.js';
import solicitudRepo from '../repositories/solicitud.repository.js';
import { cupoDeAsesor, decorarAsesores } from './cupo.service.js';
import { asesorPublico, combinarAsesor , solicitud as serializarSolicitud } from './serializadores.service.js';
import { vistaPropia } from './usuario.service.js';
import { DEPARTAMENTOS, GRADOS, LIMITES, LINEAS, TITULOS } from '../config/catalogos.js';
import { conflicto, noEncontrado, prohibido, solicitudInvalida } from '../utils/errores.js';
import { exigir, largoEntre, texto } from '../utils/validar.js';
import { hoy } from '../utils/fechas.js';

export async function listarAsesores(autenticado) {
  const asesores = await decorarAsesores(await usuarioRepo.findAsesoresActivos());
  return { asesores: asesores.map((a) => asesorPublico(a, autenticado)) };
}

export async function obtenerAsesor(id, autenticado) {
  const a = await usuarioRepo.findAsesorById(id);

  if (!a || a.rol !== 'asesor' || a.estado !== 'activo') {
    throw noEncontrado('El asesor no existe o aún no está habilitado.');
  }

  const [decorado] = await decorarAsesores([a]);

  return {
    asesor: asesorPublico(decorado, autenticado)
  };
}

// Ficha propia: grado, departamento, líneas (hasta 3), experiencia y cupo máximo.
export async function actualizarFicha(usuario, f) {
  const e = {};

  if (!GRADOS.includes(f.grado)) {
    e.grado = 'Grado no válido';
  }

  if (!DEPARTAMENTOS.includes(f.departamento)) {
    e.departamento = 'Departamento no válido';
  }

  const lineas = Array.isArray(f.lineas)
    ? [...new Set(f.lineas)]
    : [];

  if (
    lineas.length < 1 ||
    lineas.length > LIMITES.maximoLineas ||
    lineas.some((l) => !LINEAS.includes(l))
  ) {
    e.lineas = `Elige entre 1 y ${LIMITES.maximoLineas} líneas válidas`;
  }

  if (!largoEntre(f.experiencia, 30, 800)) {
    e.experiencia = 'Describe tu experiencia (entre 30 y 800 caracteres)';
  }

  // Recupera los datos actuales del asesor.
  const registro = requerir(
    await usuarioRepo.findAsesorById(usuario.id),
    'No se encontró el perfil del asesor.'
  );

  const asesorActual = combinarAsesor(registro);

  const cupo = Number(f.cupoMax);

  // Comprueba que el nuevo cupo no sea inferior a los trabajos actuales.
  const cupoActual = await cupoDeAsesor(asesorActual);

  if (!Number.isInteger(cupo) || cupo < cupoActual.cargo) {
    e.cupoMax = `No puede ser menor a los ${cupoActual.cargo} trabajos a cargo`;
  } else if (cupo > LIMITES.cupoMaximoPermitido) {
    e.cupoMax = `El cupo máximo no puede superar ${LIMITES.cupoMaximoPermitido}`;
  }

  exigir(e);

  // Actualiza el registro de Asesor, no el de Usuario.
  const perfil = requerir(
    await Asesor.findOne({
      where: { idUsuario: usuario.id }
    }),
    'No se encontró el registro específico del asesor.'
  );

  await perfil.update({
    grado: f.grado,
    titulo: f.grado !== asesorActual.grado
      ? TITULOS[f.grado]
      : asesorActual.titulo,
    departamento: f.departamento,
    lineas,
    experiencia: texto(f.experiencia),
    cupoMax: cupo
  });

  // Recupera nuevamente el usuario actualizado.
  const actualizado = requerir(
    await usuarioRepo.findOne(usuario.id),
    'No se pudo recuperar el usuario actualizado.'
  );

  return {
    user: await vistaPropia(actualizado)
  };
}

export async function solicitarAsesoria(usuario, { trabajoId, asesorId, mensaje }) {
  const t = await trabajoRepo.findOne(trabajoId);
  if (!t || !t.idsIntegrantes().includes(usuario.id)) throw noEncontrado('No encontramos tu trabajo.');
  if (t.responsableId !== usuario.id) throw prohibido('Solo el responsable del equipo puede solicitar asesoría.');
  if (!['propuesta', 'en_desarrollo'].includes(t.estado)) throw conflicto('Solo un trabajo vigente puede solicitar asesoría.');
  if (t.asesorId) throw conflicto('Tu trabajo ya tiene asesor asignado.');
  if (!largoEntre(mensaje, 20, 600)) throw solicitudInvalida('El mensaje de sustento debe tener entre 20 y 600 caracteres.');
  const registroAsesor = await usuarioRepo.findAsesorById(asesorId);
  if (
    !registroAsesor ||
    registroAsesor.rol !== 'asesor' ||
    registroAsesor.estado !== 'activo'
  ) {throw noEncontrado('El asesor no está disponible.');}
  const asesor = combinarAsesor(registroAsesor);
  const activa = await solicitudRepo.findPendienteByTrabajo(trabajoId);
  if (activa) throw conflicto('activa', { solicitud: serializarSolicitud(activa) });
  if ((await cupoDeAsesor(asesor)).disponible <= 0) throw conflicto('sincupo');
  if (!asesor.lineas.includes(t.linea)) throw conflicto(`${asesor.titulo} ${asesor.nombres} ${asesor.apellidos} solo recibe solicitudes de sus líneas declaradas.`);
  const creada = requerir(await solicitudRepo.create({ trabajoId, asesorId, mensaje: texto(mensaje), estado: 'pendiente', fecha: hoy(), motivo: '' }));
  return { solicitud: serializarSolicitud(creada) };
}

export async function retirarSolicitud(usuario, id) {
  const s = await solicitudRepo.findOne(id);
  if (!s) throw noEncontrado('No encontramos la solicitud.');
  const t = await trabajoRepo.findOne(s.trabajoId);
  if (t.responsableId !== usuario.id) throw prohibido('Solo el responsable del equipo puede retirar la solicitud.');
  if (s.estado !== 'pendiente') throw conflicto('La solicitud ya no está pendiente.');
  return { solicitud: serializarSolicitud(await actualizarYObtener(solicitudRepo, id, { estado: 'retirada', fechaResolucion: hoy() })) };
}

async function cargarSolicitudPendiente(usuario, id) {
  const s = await solicitudRepo.findOne(id);
  if (!s || s.asesorId !== usuario.id) throw noEncontrado('No encontramos la solicitud.');
  if (s.estado !== 'pendiente') throw conflicto('La solicitud ya fue resuelta.');
  return s;
}

// Aceptar valida el cupo en ese momento y asigna el asesor al trabajo (que pasa a «en desarrollo»).
export async function aceptarSolicitud(usuario, id) {
  const s = await cargarSolicitudPendiente(usuario, id);
  if ((await cupoDeAsesor(usuario)).disponible <= 0) throw conflicto('Ya no tienes cupo disponible. Termina una asesoría vigente o pide ampliar tu cupo máximo.');
  // Acepta, retira las demás pendientes y asigna el asesor al trabajo (una transacción en el repositorio).
  requerir(await solicitudRepo.aceptar({ id, trabajoId: s.trabajoId, asesorId: usuario.id, fecha: hoy() }));
  return { trabajoId: s.trabajoId };
}

export async function rechazarSolicitud(usuario, id, { motivo }) {
  await cargarSolicitudPendiente(usuario, id);
  if (texto(motivo).length < 20) throw solicitudInvalida('El motivo es obligatorio (mínimo 20 caracteres); el estudiante lo verá en su bandeja.');
  return { solicitud: serializarSolicitud(await actualizarYObtener(solicitudRepo, id, { estado: 'rechazada', fechaResolucion: hoy(), motivo: texto(motivo) })) };
}

export async function terminarAsesoria(usuario, trabajoId, { motivo }) {
  const t = await trabajoRepo.findOne(trabajoId);
  if (!t || t.asesorId !== usuario.id) throw noEncontrado('No encontramos ese trabajo entre tus asesorados.');
  if (!['propuesta', 'en_desarrollo'].includes(t.estado)) throw conflicto('Solo se puede terminar la asesoría de un trabajo vigente.');
  if (texto(motivo).length < 20) throw solicitudInvalida('El motivo es obligatorio (mínimo 20 caracteres).');
  const historial = [...(t.historialAsesoria || []), { asesorId: usuario.id, motivo: texto(motivo), fecha: hoy() }];
  requerir(await trabajoRepo.update({ asesorId: null, historialAsesoria: historial }, trabajoId));
  return { mensaje: 'Asesoría terminada.' };
}
