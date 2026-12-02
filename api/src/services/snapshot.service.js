// Foto de los datos que cada rol puede ver. El frontend la usa como su "base de datos" de lectura
// y la vuelve a pedir después de cada operación de escritura.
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
const porId = (lista) => Object.fromEntries(lista.map((x) => [x.id, x]));

export async function construirSnapshot(usuario) {
  const vacio = { usuarios: [], trabajos: [], solicitudes: [], entregables: [], avances: [], sustentaciones: [], invitaciones: [], borradores: {} };
  const autenticado = !!usuario;
  const activos = await decorarAsesores(await usuarioRepo.findAsesoresActivos());
  const publicos = activos.map((a) => S.asesorPublico(a, autenticado));

  // Visitante: solo el directorio público de asesores.
  if (!usuario) return { hoy: hoy(), me: null, db: { ...vacio, usuarios: publicos } };

  if (usuario.rol === 'admin') {
    const todos = await usuarioRepo.findAll();
    const asesores = await decorarAsesores(todos.filter((u) => u.rol === 'asesor'));
    const decorados = porId(asesores);
    const usuarios = todos.map((u) => S.usuarioCompleto(decorados[u.id] || u));
    const trabajos = await trabajoRepo.findAll();
    const entregables = await entregableRepo.findByTrabajos(trabajos.map((t) => t.id));
    return {
      hoy: hoy(), me: usuarios.find((u) => u.id === usuario.id),
      db: {
        ...vacio, usuarios, trabajos: trabajos.map(S.trabajo), solicitudes: (await solicitudRepo.findAll()).map(S.solicitud),
        entregables: entregables.map(S.entregable), avances: (await avanceRepo.findAll()).map(S.avance),
        sustentaciones: (await sustentacionRepo.findAll()).map(S.sustentacion), invitaciones: (await invitacionRepo.findAll()).map(S.invitacion),
      },
    };
  }

  let me = S.usuarioCompleto(usuario);
  let trabajos;
  let solicitudes;
  let idsConPlan; // trabajos de los que se entregan plan, avances y sustentación

  if (usuario.rol === 'estudiante') {
    trabajos = await trabajoRepo.findByEstudiante(usuario.id);
    idsConPlan = trabajos.map((t) => t.id);
    solicitudes = await solicitudRepo.findByTrabajos(idsConPlan);
  } else {
    me = S.usuarioCompleto(activos.find((a) => a.id === usuario.id) || usuario);
    const propios = await trabajoRepo.findByAsesor(usuario.id);
    solicitudes = await solicitudRepo.findByAsesor(usuario.id);
    const solicitados = await trabajoRepo.findByIds(unicos(solicitudes.map((s) => s.trabajoId)));
    trabajos = Object.values(porId([...propios, ...solicitados]));
    idsConPlan = propios.map((t) => t.id);
  }

  const entregables = await entregableRepo.findByTrabajos(idsConPlan);
  const avances = await avanceRepo.findByEntregables(entregables.map((e) => e.id));
  const sustentaciones = await sustentacionRepo.findByTrabajos(idsConPlan);
  const estudiantes = await usuarioRepo.findByIds(unicos(trabajos.flatMap((t) => t.idsIntegrantes())));
  const usuarios = Object.values({ ...porId(publicos), ...porId(estudiantes.map(S.estudianteBasico)), [me.id]: me });
  const borrador = usuario.rol === 'estudiante' ? await borradorRepo.findOne(usuario.id) : null;

  return {
    hoy: hoy(), me,
    db: {
      ...vacio, usuarios, trabajos: trabajos.map(S.trabajo), solicitudes: solicitudes.map(S.solicitud), entregables: entregables.map(S.entregable),
      avances: avances.map(S.avance), sustentaciones: sustentaciones.map(S.sustentacion), borradores: borrador ? { [usuario.id]: borrador.datos } : {},
    },
  };
}
