// Foto de los datos que cada rol puede ver. El frontend la usa como su "base de datos" de lectura
// y la vuelve a pedir después de cada operación de escritura.
import { Estudiante } from '../models/relaciones.js';
import usuarioRepo from '../repositories/usuario.repository.js';
import trabajoRepo from '../repositories/trabajo.repository.js';
import solicitudRepo from '../repositories/solicitud.repository.js';
import entregableRepo from '../repositories/entregable.repository.js';
import avanceRepo from '../repositories/avance.repository.js';
import sustentacionRepo from '../repositories/sustentacion.repository.js';
import invitacionRepo from '../repositories/invitacion.repository.js';
import borradorRepo from '../repositories/borrador.repository.js';
import { decorarAsesores } from './cupo.service.js';
import * as S from './serializadores.service.js';
import { hoy } from '../utils/fechas.js';


const unicos = (lista) => [...new Set(lista)];

const porId = (lista) =>
  Object.fromEntries(lista.map((x) => [x.id, x]));

export async function construirSnapshot(usuario) {
  const vacio = {
    usuarios: [],
    trabajos: [],
    solicitudes: [],
    entregables: [],
    avances: [],
    sustentaciones: [],
    invitaciones: [],
    borradores: {}
  };

  const autenticado = !!usuario;

  // Recupera los asesores activos junto con sus perfiles específicos.
  const registrosAsesores = await usuarioRepo.findAsesoresActivos();

  // Combina Usuario + Asesor y calcula sus cupos y jurados.
  const activos = await decorarAsesores(registrosAsesores);

  // Prepara la información pública de los asesores.
  const publicos = activos.map((a) =>
    S.asesorPublico(a, autenticado)
  );

  // VISITANTE: solamente puede consultar el directorio público.
  if (!usuario) {
    return {
      hoy: hoy(),
      me: null,
      db: {
        ...vacio,
        usuarios: publicos
      }
    };
  }

  // ADMINISTRADOR: puede consultar todos los usuarios y trabajos.
  if (usuario.rol === 'admin') {
    // Recupera todos los usuarios incluyendo el perfil de Asesor.
    const todos = await usuarioRepo.findAllConAsesores();

    // Calcula los datos adicionales de los asesores.
    const registros = todos.filter((u) => u.rol === 'asesor');

    const asesores = await decorarAsesores(registros);

    const decorados = porId(asesores);

    // Combina los datos de los asesores con los demás usuarios.
    const usuarios = todos.map((u) => {
      if (u.rol === 'asesor') {
        const asesor = decorados[u.id] || S.combinarAsesor(u);

        return S.usuarioCompleto(asesor);
      }

      return S.usuarioCompleto(u);
    });

    const trabajos = await trabajoRepo.findAll();

    const entregables = await entregableRepo.findByTrabajos(
      trabajos.map((t) => t.id)
    );

    return {
      hoy: hoy(),

      me: usuarios.find((u) => u.id === usuario.id),

      db: {
        ...vacio,

        usuarios,

        trabajos: trabajos.map(S.trabajo),

        solicitudes: (await solicitudRepo.findAll()).map(S.solicitud),

        entregables: entregables.map(S.entregable),

        avances: (await avanceRepo.findAll()).map(S.avance),

        sustentaciones: (await sustentacionRepo.findAll()).map(S.sustentacion),

        invitaciones: (await invitacionRepo.findAll()).map(S.invitacion)
      }
    };
  }

  // INFORMACIÓN COMÚN DE ESTUDIANTES Y ASESORES.
  let me = S.usuarioCompleto(usuario);

  if (usuario.rol === 'estudiante') {
  const perfil = await Estudiante.findByPk(usuario.id);
  const datosEstudiante = perfil
    ? perfil.get({ plain: true })
    : {};

  me = {
    ...me,
    codigo: datosEstudiante.codigo || '',
    carrera: datosEstudiante.carrera || '',
    ciclo: datosEstudiante.ciclo || ''
  };
}

  let trabajos;
  let solicitudes;
  let idsConPlan;

  // ESTUDIANTE: obtiene sus trabajos y solicitudes.
  if (usuario.rol === 'estudiante') {
    trabajos = await trabajoRepo.findByEstudiante(usuario.id);

    idsConPlan = trabajos.map((t) => t.id);

    solicitudes = await solicitudRepo.findByTrabajos(idsConPlan);

  } else {
    // ASESOR: obtiene su perfil completo desde los asesores activos.
    const asesorActual = activos.find(
      (a) => a.id === usuario.id
    );

    me = S.usuarioCompleto(
      asesorActual || usuario
    );

    // Trabajos que tiene asignados como asesor.
    const propios = await trabajoRepo.findByAsesor(usuario.id);

    // Solicitudes que ha recibido.
    solicitudes = await solicitudRepo.findByAsesor(usuario.id);

    // Trabajos relacionados con las solicitudes recibidas.
    const solicitados = await trabajoRepo.findByIds(
      unicos(solicitudes.map((s) => s.trabajoId))
    );

    // Evita duplicar trabajos.
    trabajos = Object.values(
      porId([...propios, ...solicitados])
    );

    // Solo los trabajos propios incluyen entregables, avances y sustentaciones.
    idsConPlan = propios.map((t) => t.id);
  }

  // Recupera información relacionada con los trabajos.
  const entregables = await entregableRepo.findByTrabajos(idsConPlan);

  const avances = await avanceRepo.findByEntregables(
    entregables.map((e) => e.id)
  );

  const sustentaciones = await sustentacionRepo.findByTrabajos(idsConPlan);

  // Recupera los estudiantes que forman parte de los trabajos.
  const estudiantes = await usuarioRepo.findByIds(
    unicos(
      trabajos.flatMap((t) => t.idsIntegrantes())
    )
  );

  // Construye la lista de usuarios visible para el usuario autenticado.
  const usuarios = Object.values({
    ...porId(publicos),

    ...porId(estudiantes.map(S.estudianteBasico)),

    [me.id]: me
  });

  // Los borradores solamente corresponden a estudiantes.
  const borrador = usuario.rol === 'estudiante'
    ? await borradorRepo.findOne(usuario.id)
    : null;

  return {
    hoy: hoy(),
    me,
    db: {
      ...vacio,
      usuarios,
      trabajos: trabajos.map(S.trabajo),
      solicitudes: solicitudes.map(S.solicitud),
      entregables: entregables.map(S.entregable),
      avances: avances.map(S.avance),
      sustentaciones: sustentaciones.map(S.sustentacion),
      borradores: borrador
        ? { [usuario.id]: borrador.datos }
        : {}
    }
  };
}
