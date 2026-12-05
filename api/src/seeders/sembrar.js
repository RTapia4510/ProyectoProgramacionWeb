// Crea las tablas (si faltan) y carga los datos de ejemplo. Usado por migrate.js y por el reinicio de demostración.
import { sequelize, Usuario, Estudiante, Asesor, Admin, Trabajo, TrabajoIntegrante, Solicitud, Entregable, Avance, Comentario, Sustentacion, SustentacionJurado, Invitacion } from '../models/relaciones.js';
import { crearDatosEjemplo } from './seedData.js';
import { generarPassword } from '../services/password.service.js';

export async function sembrar({ reset = false } = {}) {
  await sequelize.sync({ force: reset });

  if (!reset && (await Usuario.count()) > 0) {
    return {
      omitido: true,
      motivo: 'La base de datos ya contiene datos. Usa --reset para reemplazarlos.'
    };
  }

  const datos = crearDatosEjemplo();

  await sequelize.transaction(async (transaction) => {
    const opc = { transaction };

    // 1. Usuarios
    await Usuario.bulkCreate(
      await Promise.all(
        datos.usuarios.map(async ({ password, ...u }) => ({
          id: u.id,
          rol: u.rol,
          estado: u.estado,
          nombres: u.nombres,
          apellidos: u.apellidos,
          email: u.email.toLowerCase(),
          password: await generarPassword(password),
          telefono: u.telefono || '',
          notif: u.notif,
          motivoBloqueo: u.motivoBloqueo
        }))
      ),
      opc
    );

    // 2. Perfiles de estudiantes
    await Estudiante.bulkCreate(
      datos.usuarios
        .filter(u => u.rol === 'estudiante')
        .map(u => ({
          idUsuario: u.id,
          codigo: u.codigo,
          carrera: u.carrera,
          ciclo: u.ciclo
        })),
      opc
    );

    // 3. Perfiles de asesores
    await Asesor.bulkCreate(
      datos.usuarios
        .filter(u => u.rol === 'asesor')
        .map(u => ({
          idUsuario: u.id,
          titulo: u.titulo,
          grado: u.grado,
          departamento: u.departamento,
          lineas: u.lineas,
          experiencia: u.experiencia,
          cupoMax: u.cupoMax,
          ocupadosBase: u.ocupadosBase,
          tiempoRevision: u.tiempoRevision,
          asesorados: u.asesorados,
          concluidos: u.concluidos,
          jurados: u.jurados,
          juradosBase: u.juradosBase,
          conflictos: u.conflictos,
          solicitadoEl: u.solicitadoEl
        })),
      opc
    );

    // 4. Perfiles de administradores
    await Admin.bulkCreate(
      datos.usuarios
        .filter(u => u.rol === 'admin')
        .map(u => ({
          idUsuario: u.id
        })),
      opc
    );
    
    // Sincronizar secuencia
    await sequelize.query(
      `SELECT setval(
        pg_get_serial_sequence('usuarios', 'id'),
        (SELECT MAX(id) FROM usuarios)
      )`,
      { transaction }
    );

    // 5. Trabajos: PostgreSQL genera sus IDs.
    const trabajosCreados = await Trabajo.bulkCreate(
      datos.trabajos.map(({ clave, integrantes, ...t }) => t),
      { ...opc, returning: true }
    );

    const mapaTrabajos = new Map(
      datos.trabajos.map((t, i) => [t.clave, trabajosCreados[i].id])
    );

    // 6. Integrantes de cada trabajo.
    await TrabajoIntegrante.bulkCreate(
      datos.trabajos.flatMap((t) =>
        t.integrantes.map((usuarioId) => ({
          trabajoId: mapaTrabajos.get(t.clave),
          usuarioId
        }))
      ),
      opc
    );

    // 7. Solicitudes.
    await Solicitud.bulkCreate(
      datos.solicitudes.map(({ trabajoClave, ...s }) => ({
        ...s,
        trabajoId: mapaTrabajos.get(trabajoClave)
      })),
      opc
    );

    // 8. Entregables.
    const entregablesCreados = await Entregable.bulkCreate(
      datos.entregables.map(({ clave, trabajoClave, ...e }) => ({
        ...e,
        trabajoId: mapaTrabajos.get(trabajoClave)
      })),
      { ...opc, returning: true }
    );

    const mapaEntregables = new Map(
      datos.entregables.map((e, i) => [
        e.clave,
        entregablesCreados[i].id
      ])
    );

    // 9. Avances.
    const avancesCreados = await Avance.bulkCreate(
      datos.avances.map(({ clave, entregableClave, comentarios, ...a }) => ({
        ...a,
        entregableId: mapaEntregables.get(entregableClave)
      })),
      { ...opc, returning: true }
    );

    const mapaAvances = new Map(
      datos.avances.map((a, i) => [
        a.clave,
        avancesCreados[i].id
      ])
    );

    // 10. Comentarios.
    await Comentario.bulkCreate(
      datos.avances.flatMap((a) =>
        a.comentarios.map((c) => ({
          ...c,
          avanceId: mapaAvances.get(a.clave)
        }))
      ),
      opc
    );

    // 11. Sustentaciones.
    const sustentacionesCreadas = await Sustentacion.bulkCreate(
      datos.sustentaciones.map(({ trabajoClave, jurado, ...s }) => ({
        ...s,
        trabajoId: mapaTrabajos.get(trabajoClave)
      })),
      { ...opc, returning: true }
    );

    // 12. Jurados.
    await SustentacionJurado.bulkCreate(
      datos.sustentaciones.flatMap((s, i) =>
        s.jurado.map((usuarioId) => ({
          sustentacionId: sustentacionesCreadas[i].id,
          usuarioId
        }))
      ),
      opc
    );

    // 13. Invitaciones.
    await Invitacion.bulkCreate(datos.invitaciones, opc);
  });

  return {
    omitido: false,
    resumen: {
      usuarios: datos.usuarios.length,
      trabajos: datos.trabajos.length,
      solicitudes: datos.solicitudes.length,
      entregables: datos.entregables.length,
      avances: datos.avances.length,
      sustentaciones: datos.sustentaciones.length,
      invitaciones: datos.invitaciones.length
    }
  };
}