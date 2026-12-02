// Crea las tablas (si faltan) y carga los datos de ejemplo. Usado por migrate.js y por el reinicio de demostración.
import { sequelize, Usuario, Trabajo, TrabajoIntegrante, Solicitud, Entregable, Avance, Comentario, Sustentacion, SustentacionJurado, Invitacion } from '../models/index.js';
import { cifrarPassword } from '../services/password.service.js';
import { crearDatosEjemplo } from './seedData.js';

export async function sembrar({ reset = false } = {}) {
  await sequelize.sync({ force: reset });
  if (!reset && (await Usuario.count()) > 0) return { omitido: true, motivo: 'La base de datos ya contiene datos. Usa --reset para reemplazarlos.' };

  const datos = crearDatosEjemplo();
  await sequelize.transaction(async (transaction) => {
    const opc = { transaction };
    await Usuario.bulkCreate(datos.usuarios.map(({ password, ...u }) => ({ ...u, email: u.email.toLowerCase(), passwordHash: cifrarPassword(password) })), opc);
    await Trabajo.bulkCreate(datos.trabajos.map(({ integrantes, ...t }) => t), opc);
    await TrabajoIntegrante.bulkCreate(datos.trabajos.flatMap((t) => t.integrantes.map((usuarioId) => ({ trabajoId: t.id, usuarioId }))), opc);
    await Solicitud.bulkCreate(datos.solicitudes, opc);
    await Entregable.bulkCreate(datos.entregables, opc);
    await Avance.bulkCreate(datos.avances.map(({ comentarios, ...a }) => a), opc);
    await Comentario.bulkCreate(datos.avances.flatMap((a) => a.comentarios.map((c) => ({ ...c, avanceId: a.id }))), opc);
    await Sustentacion.bulkCreate(datos.sustentaciones.map(({ jurado, ...s }) => s), opc);
    await SustentacionJurado.bulkCreate(datos.sustentaciones.flatMap((s) => s.jurado.map((usuarioId) => ({ sustentacionId: s.id, usuarioId }))), opc);
    await Invitacion.bulkCreate(datos.invitaciones, opc);
  });
  return {
    omitido: false,
    resumen: {
      usuarios: datos.usuarios.length, trabajos: datos.trabajos.length, solicitudes: datos.solicitudes.length, entregables: datos.entregables.length,
      avances: datos.avances.length, sustentaciones: datos.sustentaciones.length, invitaciones: datos.invitaciones.length,
    },
  };
}
