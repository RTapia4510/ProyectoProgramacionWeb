import {
  Usuario,
  Estudiante,
  Asesor,
  Admin,
  Trabajo,
  Solicitud,
  Entregable,
  Avance,
  Comentario,
  Sustentacion,
  Borrador,
} from '../models/relaciones.js';

export const obtenerBootstrap = async (req, res) => {
  try {
    const [usuariosDb, trabajosDb, solicitudesDb, entregablesDb, avancesDb, sustentacionesDb, borradoresDb] =
      await Promise.all([
        Usuario.findAll({
          include: [
            { model: Estudiante, as: 'estudiante' },
            { model: Asesor, as: 'asesor' },
            { model: Admin, as: 'admin' },
          ],
          order: [['id', 'ASC']],
        }),
        Trabajo.findAll({
          include: [{ model: Usuario, as: 'integrantes', attributes: ['id'], through: { attributes: [] } }],
          order: [['id', 'ASC']],
        }),
        Solicitud.findAll({ order: [['id', 'ASC']] }),
        Entregable.findAll({ order: [['trabajoId', 'ASC'], ['orden', 'ASC']] }),
        Avance.findAll({
          include: [{ model: Comentario, as: 'comentarios' }],
          order: [['id', 'ASC']],
        }),
        Sustentacion.findAll({
          include: [{ model: Usuario, as: 'jurado', attributes: ['id'], through: { attributes: [] } }],
          order: [['id', 'ASC']],
        }),
        Borrador.findAll(),
      ]);

    const usuarios = usuariosDb.map((u) => {
      const base = {
        id: u.id,
        rol: u.rol,
        estado: u.estado,
        nombres: u.nombres,
        apellidos: u.apellidos,
        email: u.email,
        motivoBloqueo: u.motivoBloqueo || '',
      };
      if (u.rol === 'estudiante' && u.estudiante) {
        return {
          ...base,
          codigo: u.estudiante.codigo,
          carrera: u.estudiante.carrera,
          ciclo: u.estudiante.ciclo,
          telefono: '',
        };
      }
      if (u.rol === 'asesor' && u.asesor) {
        return {
          ...base,
          titulo: u.asesor.titulo || '',
          grado: u.asesor.grado || '',
          departamento: u.asesor.departamento || '',
          lineas: u.asesor.lineas || [],
          experiencia: u.asesor.experiencia || '',
          cupoMax: u.asesor.cupoMax,
          ocupadosBase: u.asesor.ocupadosBase,
          tiempoRevision: u.asesor.tiempoRevision,
          asesorados: u.asesor.asesorados,
          concluidos: u.asesor.concluidos,
          jurados: u.asesor.jurados,
          juradosBase: u.asesor.juradosBase,
          conflictos: u.asesor.conflictos || {},
          solicitadoEl: u.asesor.solicitadoEl || null,
          telefono: '',
        };
      }
      return { ...base, departamento: 'Coordinación TFC', telefono: '' };
    });

    const trabajos = trabajosDb.map((t) => ({
      id: t.id,
      codigo: t.codigo,
      titulo: t.titulo,
      linea: t.linea,
      carrera: t.carrera,
      estado: t.estado,
      resumen: t.resumen,
      objetivos: t.objetivos,
      palabras: t.palabras || [],
      registrado: t.registrado,
      motivoEstado: t.motivoEstado || '',
      cerradoEn: t.cerradoEn || null,
      historialAsesoria: t.historialAsesoria || [],
      responsableId: t.responsableId,
      asesorId: t.asesorId ?? null,
      integrantes: (t.integrantes || []).map((m) => m.id),
    }));

    const solicitudes = solicitudesDb.map((s) => s.toJSON());
    const entregables = entregablesDb.map((e) => e.toJSON());
    const avances = avancesDb.map((a) => ({
      ...a.toJSON(),
      comentarios: (a.comentarios || []).sort((x, y) => x.id - y.id).map((c) => c.toJSON()),
    }));
    const sustentaciones = sustentacionesDb.map((su) => ({
      ...su.toJSON(),
      jurado: (su.jurado || []).map((j) => j.id),
    }));

    const borradores = {};
    for (const b of borradoresDb) {
      borradores[b.usuarioId] = b.datos;
    }

    return res.json({
      usuarios,
      trabajos,
      solicitudes,
      entregables,
      avances,
      sustentaciones,
      borradores,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudieron cargar los datos del sistema' });
  }
};