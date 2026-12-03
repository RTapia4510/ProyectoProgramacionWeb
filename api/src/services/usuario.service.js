// Perfil de la cuenta propia y búsqueda de estudiantes para armar el equipo.
import { sequelize, Estudiante, Asesor } from '../models/relaciones.js';
import usuarioRepo from '../repositories/usuario.repository.js';
import trabajoRepo from '../repositories/trabajo.repository.js';
import { cupoDeAsesor } from './cupo.service.js';
import { verificarPassword } from './password.service.js';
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
  const cambiosUsuario = {};
  const cambiosRol = {};

  // Datos comunes a todos los roles.
  if (datos.nombres !== undefined) {
    if (!texto(datos.nombres)) {
      errores.nombres = 'Campo obligatorio';
    } else {
      cambiosUsuario.nombres = texto(datos.nombres);
    }
  }

  if (datos.apellidos !== undefined) {
    if (!texto(datos.apellidos)) {
      errores.apellidos = 'Campo obligatorio';
    } else {
      cambiosUsuario.apellidos = texto(datos.apellidos);
    }
  }

  if (datos.notif !== undefined) {
    if (datos.notif && typeof datos.notif === 'object' && !Array.isArray(datos.notif)) {
      cambiosUsuario.notif = datos.notif;
    } else {
      errores.notif = 'Configuración de notificaciones no válida';
    }
  }

  // Datos específicos del estudiante.
  if (usuario.rol === 'estudiante') {
    if (datos.carrera !== undefined) {
      if (!CARRERAS.includes(datos.carrera)) {
        errores.carrera = 'Carrera no válida';
      } else {
        cambiosRol.carrera = datos.carrera;
      }
    }

    if (datos.ciclo !== undefined) {
      if (!CICLOS.includes(datos.ciclo)) {
        errores.ciclo = 'Ciclo no válido';
      } else {
        cambiosRol.ciclo = datos.ciclo;
      }
    }
  }

  // Datos específicos del asesor.
  if (usuario.rol === 'asesor') {
    if (datos.grado !== undefined) {
      if (!GRADOS.includes(datos.grado)) {
        errores.grado = 'Grado no válido';
      } else {
        cambiosRol.grado = datos.grado;
        cambiosRol.titulo = TITULOS[datos.grado];
      }
    }

    if (datos.departamento !== undefined) {
      if (!DEPARTAMENTOS.includes(datos.departamento)) {
        errores.departamento = 'Departamento no válido';
      } else {
        cambiosRol.departamento = datos.departamento;
      }
    }
  }

  exigir(errores);

  // Actualiza Usuario y su tabla secundaria en una sola transacción.
  const actualizado = await sequelize.transaction(async (transaction) => {
    if (Object.keys(cambiosUsuario).length) {
      await usuario.update(cambiosUsuario, { transaction });
    }

    if (usuario.rol === 'estudiante' && Object.keys(cambiosRol).length) {
      const estudiante = await Estudiante.findOne({
        where: { idUsuario: usuario.id },
        transaction
      });

      if (!estudiante) {
        throw solicitudInvalida('No encontramos el registro del estudiante.');
      }

      await estudiante.update(cambiosRol, { transaction });
    }

    if (usuario.rol === 'asesor' && Object.keys(cambiosRol).length) {
      const asesor = await Asesor.findOne({
        where: { idUsuario: usuario.id },
        transaction
      });

      if (!asesor) {
        throw solicitudInvalida('No encontramos el registro del asesor.');
      }

      await asesor.update(cambiosRol, { transaction });
    }

    return usuario;
  });

  return {
    user: await vistaPropia(actualizado)
  };
}

export async function cambiarPassword(usuario, { actual, nueva }) {
  if (!verificarPassword(actual || '', usuario.password)) throw solicitudInvalida('La contraseña actual es incorrecta.');
  if (!passwordValida(nueva)) throw solicitudInvalida('La nueva contraseña debe tener al menos 8 caracteres, una mayúscula y un número.');
  requerir(await usuarioRepo.update({ password: nueva }, usuario.id));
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
