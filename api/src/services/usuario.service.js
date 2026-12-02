// Perfil de la cuenta propia y búsqueda de estudiantes para armar el equipo.
import usuarioRepo from '../repositories/usuario.repository.js';
import trabajoRepo from '../repositories/trabajo.repository.js';
import { cupoDeAsesor } from './cupo.service.js';
import { cifrarPassword, verificarPassword } from './password.service.js';
import { actualizarYObtener, requerir } from '../utils/baseDatos.js';
import { usuarioCompleto } from './serializadores.service.js';
import { CARRERAS, CICLOS, DEPARTAMENTOS, GRADOS, TITULOS } from '../config/catalogos.js';
import { solicitudInvalida } from '../utils/errores.js';
import { exigir, passwordValida, texto } from '../utils/validar.js';

// Usuario con sesión iniciada tal como lo ve él mismo (para los asesores incluye su cupo).
export const vistaPropia = async (u) => {
  const vista = usuarioCompleto(u);
  if (u.rol === 'asesor') vista.cupo = await cupoDeAsesor(u);
  return vista;
};

export async function actualizarPerfil(usuario, datos) {
  const errores = {};
  const cambios = {};
  if (datos.nombres !== undefined) { if (!texto(datos.nombres)) errores.nombres = 'Campo obligatorio'; else cambios.nombres = texto(datos.nombres); }
  if (datos.apellidos !== undefined) { if (!texto(datos.apellidos)) errores.apellidos = 'Campo obligatorio'; else cambios.apellidos = texto(datos.apellidos); }
  if (datos.telefono !== undefined) { if (datos.telefono && !/^[\d\s+]{7,15}$/.test(datos.telefono)) errores.telefono = 'Teléfono no válido'; else cambios.telefono = datos.telefono || ''; }
  if (datos.notif !== undefined && typeof datos.notif === 'object') cambios.notif = datos.notif;
  if (usuario.rol === 'estudiante') {
    if (datos.carrera !== undefined) { if (!CARRERAS.includes(datos.carrera)) errores.carrera = 'Carrera no válida'; else cambios.carrera = datos.carrera; }
    if (datos.ciclo !== undefined) { if (!CICLOS.includes(datos.ciclo)) errores.ciclo = 'Ciclo no válido'; else cambios.ciclo = datos.ciclo; }
  }
  if (usuario.rol === 'asesor') {
    if (datos.grado !== undefined) {
      if (!GRADOS.includes(datos.grado)) errores.grado = 'Grado no válido';
      else { cambios.grado = datos.grado; if (datos.grado !== usuario.grado) cambios.titulo = TITULOS[datos.grado]; }
    }
    if (datos.departamento !== undefined) { if (!DEPARTAMENTOS.includes(datos.departamento)) errores.departamento = 'Departamento no válido'; else cambios.departamento = datos.departamento; }
  }
  exigir(errores);
  const actualizado = await actualizarYObtener(usuarioRepo, usuario.id, cambios);
  return { user: await vistaPropia(actualizado) };
}

export async function cambiarPassword(usuario, { actual, nueva }) {
  if (!verificarPassword(actual || '', usuario.passwordHash)) throw solicitudInvalida('La contraseña actual es incorrecta.');
  if (!passwordValida(nueva)) throw solicitudInvalida('La nueva contraseña debe tener al menos 8 caracteres, una mayúscula y un número.');
  requerir(await usuarioRepo.update({ passwordHash: cifrarPassword(nueva) }, usuario.id));
  return { mensaje: 'Contraseña actualizada.' };
}

// Búsqueda de compañeros: indica si cada estudiante ya participa en otro trabajo vigente.
export async function buscarEstudiantes(usuario, q) {
  const consulta = texto(q);
  if (consulta.length < 3) throw solicitudInvalida('Escribe al menos 3 caracteres.');
  const actual = await trabajoRepo.findVigenteByEstudiante(usuario.id);
  const equipo = actual ? (await trabajoRepo.findOne(actual.id)).idsIntegrantes() : [usuario.id];
  const candidatos = await usuarioRepo.searchEstudiantes(consulta, equipo);
  const ocupados = await trabajoRepo.findVigentesByEstudiantes(candidatos.map((c) => c.id));
  const porUsuario = Object.fromEntries(ocupados.map((o) => [o.usuarioId, o.trabajo]));
  return {
    resultados: candidatos.map((c) => ({
      id: c.id, nombres: c.nombres, apellidos: c.apellidos, codigo: c.codigo, carrera: c.carrera, ciclo: c.ciclo,
      disponible: !porUsuario[c.id], conflicto: porUsuario[c.id] ? { titulo: porUsuario[c.id].titulo, registrado: porUsuario[c.id].registrado } : null,
    })),
  };
}
