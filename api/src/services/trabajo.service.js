// Registro y gestión del trabajo de fin de carrera: ficha, estado, equipo y borrador.
import { actualizarYObtener, requerir } from '../utils/baseDatos.js';
import { Estudiante } from '../models/relaciones.js';
import trabajoRepo from '../repositories/trabajo.repository.js';
import usuarioRepo from '../repositories/usuario.repository.js';
import solicitudRepo from '../repositories/solicitud.repository.js';
import entregableRepo from '../repositories/entregable.repository.js';
import avanceRepo from '../repositories/avance.repository.js';
import borradorRepo from '../repositories/borrador.repository.js';
import { trabajo as serializar } from './serializadores.service.js';
import { hayAprobado } from './dominio.service.js';
import { ESTADOS_VIGENTES, LIMITES, LINEAS } from '../config/catalogos.js';
import { conflicto, noEncontrado, prohibido, solicitudInvalida } from '../utils/errores.js';
import { exigir, largoEntre, texto } from '../utils/validar.js';
import { hoy } from '../utils/fechas.js';

const esVigente = (t) => ESTADOS_VIGENTES.includes(t.estado);

// Carga el trabajo y comprueba que el usuario sea integrante (o el responsable si se exige).
async function cargarDeEquipo(usuario, id, { soloResponsable = false } = {}) {
  const t = await trabajoRepo.findOne(id);
  if (!t || !t.idsIntegrantes().includes(usuario.id)) throw noEncontrado('No encontramos este trabajo.');
  if (soloResponsable && t.responsableId !== usuario.id) throw prohibido('Solo el responsable del equipo puede realizar esta acción.');
  return t;
}

const validarFicha = (f, { editando = false } = {}) => {
  const e = {};
  const n = texto(f.titulo).length;
  if (n < 20 || n > 160) e.titulo = 'El título debe tener entre 20 y 160 caracteres';
  if (!LINEAS.includes(f.linea)) e.linea = 'Debes elegir una línea de investigación';
  if (!largoEntre(f.resumen, 300, 1200)) e.resumen = 'El resumen debe tener entre 300 y 1200 caracteres';
  if (!largoEntre(f.objetivos, 20, 1000)) e.objetivos = 'Describe al menos un objetivo (mínimo 20 caracteres)';
  const palabras = Array.isArray(f.palabras) ? f.palabras.map(texto).filter(Boolean) : [];
  if (palabras.length < 3 || palabras.length > 6) e.palabras = 'Agrega entre 3 y 6 palabras clave';
  exigir(e, 'No pudimos registrar el trabajo: revisa los campos marcados.');
  return { titulo: texto(f.titulo), linea: f.linea, resumen: texto(f.resumen), objetivos: texto(f.objetivos), palabras: [...new Set(palabras)], editando };
};

export async function crearTrabajo(usuario, f) {
  const vigente = await trabajoRepo.findVigenteByEstudiante(usuario.id);

  if (vigente) {
    throw conflicto('Ya tienes un trabajo vigente.', {
      vigente: serializar(vigente)
    });
  }

  // La carrera pertenece al perfil Estudiante, no a la tabla Usuario.
  const perfilEstudiante = requerir(
    await Estudiante.findByPk(usuario.id),
    'No encontramos el perfil académico del estudiante.'
  );

  const { editando, ...datos } = validarFicha(f);

  const numero = String(
    requerir(await trabajoRepo.getSiguienteNumero())
  ).padStart(3, '0');

  // El repositorio crea el trabajo, su equipo y descarta el borrador en una sola transacción.
  const creado = requerir(
    await trabajoRepo.createConEquipo({
      datos: {
        codigo: `TFC-2026-2-${numero}`,
        carrera: perfilEstudiante.carrera,
        estado: 'propuesta',
        responsableId: usuario.id,
        registrado: hoy(),
        ...datos
      },
      integrantes: [usuario.id],
      borradorUsuarioId: usuario.id
    }),
    'No se pudo registrar el trabajo.'
  );

  return { trabajo: serializar(creado) };
}

export async function actualizarTrabajo(usuario, id, f) {
  const t = await cargarDeEquipo(usuario, id, { soloResponsable: true });
  if (!esVigente(t)) throw conflicto('Solo se puede editar la ficha de un trabajo vigente.');
  const { editando, ...datos } = validarFicha(f, { editando: true });
  if (t.asesorId && datos.linea !== t.linea) throw conflicto('No se puede cambiar la línea de investigación cuando el trabajo ya tiene asesor.');
  requerir(await trabajoRepo.update(datos, id));
  return { trabajo: serializar(await trabajoRepo.findOne(id)) };
}

// Transiciones permitidas: propuesta → desistido; en desarrollo → concluido | desistido.
export async function cambiarEstado(usuario, id, { estado, motivo }) {
  const t = await cargarDeEquipo(usuario, id, { soloResponsable: true });
  const permitidos = t.estado === 'propuesta' ? ['desistido'] : t.estado === 'en_desarrollo' ? ['concluido', 'desistido'] : [];
  if (!permitidos.includes(estado)) throw conflicto(`Un trabajo ${t.estado.replace('_', ' ')} no puede pasar a «${estado}».`);
  const min = estado === 'desistido' ? 40 : 10;
  if (texto(motivo).length < min) throw solicitudInvalida(`El motivo es obligatorio (mínimo ${min} caracteres).`);

  if (estado === 'concluido') {
    const entregables = await entregableRepo.findByTrabajo(id);
    const obligatorios = entregables.filter((e) => e.obligatorio);
    if (!obligatorios.length) throw conflicto('El trabajo aún no tiene plan de entregables.');
    const avances = await avanceRepo.findByEntregables(obligatorios.map((e) => e.id));
    const pendientes = obligatorios.filter((e) => !hayAprobado(avances.filter((a) => a.entregableId === e.id))).length;
    if (pendientes) throw conflicto(`Quedan ${pendientes} entregables sin aprobar.`);
  }
  // Al desistir también se retiran las solicitudes pendientes (misma transacción en el repositorio).
  requerir(await trabajoRepo.updateEstado(id, { estado, motivoEstado: texto(motivo), cerradoEn: hoy() }, estado === 'desistido' ? hoy() : null));
  return { trabajo: serializar(await trabajoRepo.findOne(id)) };
}

export async function agregarIntegrante(usuario, id, { usuarioId }) {
  const t = await cargarDeEquipo(usuario, id, { soloResponsable: true });
  if (!esVigente(t)) throw conflicto('El equipo solo se modifica mientras el trabajo está vigente.');
  if (t.idsIntegrantes().length >= LIMITES.equipoMaximo) throw conflicto(`El equipo ya tiene ${LIMITES.equipoMaximo} integrantes.`);
  const candidato = await usuarioRepo.findOne(usuarioId);
  if (!candidato || candidato.rol !== 'estudiante' || candidato.estado !== 'activo') throw noEncontrado('No encontramos a ese estudiante.');
  if (t.idsIntegrantes().includes(candidato.id)) throw conflicto('Ese estudiante ya integra el equipo.');
  const otro = await trabajoRepo.findVigenteByEstudiante(candidato.id, id);
  if (otro) throw conflicto('conflicto', { conflicto: { id: otro.id, titulo: otro.titulo, registrado: otro.registrado } });
  requerir(await trabajoRepo.addIntegrante(id, candidato.id));
  return { trabajo: serializar(await trabajoRepo.findOne(id)) };
}

export async function retirarIntegrante(usuario, id, usuarioId) {
  const t = await cargarDeEquipo(usuario, id, { soloResponsable: true });
  if (!t.idsIntegrantes().includes(usuarioId)) throw noEncontrado('Ese estudiante no integra el equipo.');
  if (usuarioId === t.responsableId) throw conflicto('Para retirar al responsable primero transfiere la responsabilidad a otro integrante.');
  requerir(await trabajoRepo.removeIntegrante(id, usuarioId));
  return { trabajo: serializar(await trabajoRepo.findOne(id)) };
}

export async function cambiarResponsable(usuario, id, { usuarioId }) {
  const t = await cargarDeEquipo(usuario, id, { soloResponsable: true });
  if (!t.idsIntegrantes().includes(usuarioId)) throw conflicto('El nuevo responsable debe ser integrante del equipo.');
  requerir(await trabajoRepo.update({ responsableId: usuarioId }, id));
  return { trabajo: serializar(await trabajoRepo.findOne(id)) };
}

export async function guardarBorrador(usuario, datos) {
  if (!datos || typeof datos !== 'object') throw solicitudInvalida('Borrador no válido.');
  const { titulo = '', linea = '', resumen = '', objetivos = '', palabras = [] } = datos;
  requerir(await borradorRepo.guardar(usuario.id, { titulo, linea, resumen, objetivos, palabras }));
  return { mensaje: 'Borrador guardado.' };
}

// Listado para la coordinación, con filtros opcionales.
export async function listarTrabajos({ estado, linea, carrera } = {}) {
  const where = {};
  if (estado) where.estado = estado;
  if (linea) where.linea = linea;
  if (carrera) where.carrera = carrera;
  return { trabajos: (await trabajoRepo.findAll(where)).map(serializar) };
}

export async function obtenerTrabajo(usuario, id) {
  const t = await trabajoRepo.findOne(id);
  if (!t) throw noEncontrado('No encontramos este trabajo.');
  const permitido = usuario.rol === 'admin' || t.idsIntegrantes().includes(usuario.id) || t.asesorId === usuario.id
    || (usuario.rol === 'asesor' && (await solicitudRepo.findByAsesor(usuario.id)).some((s) => s.trabajoId === id));
  if (!permitido) throw prohibido('No tienes permiso para ver este trabajo.');
  return { trabajo: serializar(t) };
}
