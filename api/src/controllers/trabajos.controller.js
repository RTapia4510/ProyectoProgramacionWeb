// HU02 - Controlador de registro y gestión de trabajos de fin de carrera
import { Op } from 'sequelize';
import {
  Trabajo,
  TrabajoIntegrante,
  Usuario,
  Estudiante,
  Asesor,
  Borrador
} from '../models/relaciones.js';

const ESTADOS_VALIDOS = ['propuesta', 'en_desarrollo', 'concluido', 'desistido'];
const ESTADOS_VIGENTES = ['propuesta', 'en_desarrollo'];

// Validar campos del trabajo (repetición de validaciones del cliente en servidor)
const validarDatosTrabajo = (datos = {}) => {
  const { titulo, linea, carrera, resumen, objetivos, palabras } = datos;

  if (typeof titulo !== 'string' || titulo.trim().length < 5)
    return 'El título debe tener al menos 5 caracteres';
  if (titulo.trim().length > 255)
    return 'El título es demasiado largo';
  if (typeof linea !== 'string' || linea.trim().length < 3)
    return 'Debe indicar una línea de investigación válida';
  if (typeof carrera !== 'string' || carrera.trim().length < 3)
    return 'Debe indicar la carrera';
  if (typeof resumen !== 'string' || resumen.trim().length < 20)
    return 'El resumen debe tener al menos 20 caracteres';
  if (objetivos !== undefined && typeof objetivos !== 'string')
    return 'Formato de objetivos inválido';
  if (palabras !== undefined && !Array.isArray(palabras))
    return 'Las palabras clave deben enviarse como una lista';

  return null;
};

// Verificar si un estudiante ya participa en otro trabajo vigente
const tieneTrabajoVigente = async (usuarioId, excluirTrabajoId = null, transaction) => {
  const whereTrabajo = {
    estado: { [Op.in]: ESTADOS_VIGENTES }
  };
  if (excluirTrabajoId) {
    whereTrabajo.id = { [Op.ne]: excluirTrabajoId };
  }

  const existente = await Trabajo.findOne({
    where: whereTrabajo,
    include: [
      {
        model: Usuario,
        as: 'integrantes',
        where: { id: usuarioId },
        attributes: ['id'],
        through: { attributes: [] }
      }
    ],
    transaction
  });

  return Boolean(existente);
};

// 1. Listar trabajos de un estudiante (con filtro opcional por estado)
export const listarTrabajosEstudiante = async (req, res) => {
  try {
    const { usuarioId, estado } = req.query;

    if (!usuarioId) {
      return res.status(400).json({ error: 'Debe indicar el usuarioId' });
    }

    const whereTrabajo = {};
    if (estado && estado !== 'todos') {
      if (!ESTADOS_VALIDOS.includes(estado)) {
        return res.status(400).json({ error: 'Estado de filtro inválido' });
      }
      whereTrabajo.estado = estado;
    }

    const trabajos = await Trabajo.findAll({
      where: whereTrabajo,
      include: [
        {
          model: Usuario,
          as: 'integrantes',
          where: { id: usuarioId },
          attributes: ['id'],
          through: { attributes: [] }
        }
      ]
    });

    const ids = trabajos.map((t) => t.id);
    const trabajosCompletos = ids.length
      ? await Trabajo.findAll({
          where: { id: { [Op.in]: ids } },
          include: [
            {
              model: Usuario,
              as: 'integrantes',
              attributes: ['id', 'nombres', 'apellidos', 'correo'],
              include: [{ model: Estudiante, as: 'estudiante' }],
              through: { attributes: [] }
            },
            {
              model: Usuario,
              as: 'responsable',
              attributes: ['id', 'nombres', 'apellidos', 'correo']
            },
            {
              model: Usuario,
              as: 'asesor',
              attributes: ['id', 'nombres', 'apellidos', 'correo'],
              include: [{ model: Asesor, as: 'asesor' }]
            }
          ],
          order: [['createdAt', 'DESC']]
        })
      : [];

    return res.json(trabajosCompletos);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudieron consultar los trabajos' });
  }
};

// 2. Obtener ficha completa de un trabajo
export const obtenerTrabajo = async (req, res) => {
  try {
    const trabajo = await Trabajo.findByPk(req.params.id, {
      include: [
        {
          model: Usuario,
          as: 'integrantes',
          attributes: ['id', 'nombres', 'apellidos', 'correo'],
          include: [{ model: Estudiante, as: 'estudiante' }],
          through: { attributes: [] }
        },
        {
          model: Usuario,
          as: 'responsable',
          attributes: ['id', 'nombres', 'apellidos', 'correo']
        },
        {
          model: Usuario,
          as: 'asesor',
          attributes: ['id', 'nombres', 'apellidos', 'correo'],
          include: [{ model: Asesor, as: 'asesor' }]
        }
      ]
    });

    if (!trabajo) {
      return res.status(404).json({ error: 'Trabajo no encontrado' });
    }

    return res.json(trabajo);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo obtener la ficha del trabajo' });
  }
};

// 3. Registrar nuevo trabajo de fin de carrera
export const crearTrabajo = async (req, res) => {
  try {
    const datos = req.body || {};
    const error = validarDatosTrabajo(datos);
    if (error) return res.status(400).json({ error });

    const { responsableId, integrantesIds = [] } = datos;
    if (!responsableId) {
      return res.status(400).json({ error: 'Debe indicar el estudiante responsable' });
    }

    const equipoIds = Array.from(new Set([responsableId, ...integrantesIds]));
    if (equipoIds.length > 3) {
      return res.status(400).json({ error: 'Un trabajo admite máximo 3 integrantes' });
    }

    const resultado = await Trabajo.sequelize.transaction(async (transaction) => {
      for (const uid of equipoIds) {
        const ocupado = await tieneTrabajoVigente(uid, null, transaction);
        if (ocupado) {
          return {
            status: 400,
            error: `El estudiante (ID ${uid}) ya participa en un trabajo vigente`
          };
        }
      }

      const total = await Trabajo.count({ transaction });
      const codigo = `TFC-2026-${String(total + 1).padStart(3, '0')}`;
      const hoy = new Date().toISOString().slice(0, 10);

      const nuevoTrabajo = await Trabajo.create(
        {
          codigo,
          titulo: datos.titulo.trim(),
          linea: datos.linea.trim(),
          carrera: datos.carrera.trim(),
          estado: 'propuesta',
          resumen: datos.resumen.trim(),
          objetivos: (datos.objetivos || '').trim(),
          palabras: (datos.palabras || []).map((p) => String(p).trim()).filter(Boolean),
          registrado: hoy,
          responsableId
        },
        { transaction }
      );

      const filasIntegrantes = equipoIds.map((usuarioId) => ({
        trabajoId: nuevoTrabajo.id,
        usuarioId
      }));
      await TrabajoIntegrante.bulkCreate(filasIntegrantes, { transaction });

      await Borrador.destroy({ where: { usuarioId: responsableId }, transaction });

      return { trabajoId: nuevoTrabajo.id };
    });

    if (resultado.error) {
      return res.status(resultado.status).json({ error: resultado.error });
    }

    const trabajoCreado = await Trabajo.findByPk(resultado.trabajoId, {
      include: [
        { model: Usuario, as: 'integrantes', through: { attributes: [] } },
        { model: Usuario, as: 'responsable' }
      ]
    });

    return res.status(201).json(trabajoCreado);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo registrar el trabajo' });
  }
};

// 4. Editar datos principales del trabajo
export const actualizarTrabajo = async (req, res) => {
  try {
    const datos = req.body || {};
    const error = validarDatosTrabajo(datos);
    if (error) return res.status(400).json({ error });

    const trabajo = await Trabajo.findByPk(req.params.id);
    if (!trabajo) {
      return res.status(404).json({ error: 'Trabajo no encontrado' });
    }

    if (!ESTADOS_VIGENTES.includes(trabajo.estado)) {
      return res.status(400).json({
        error: 'Solo se pueden editar trabajos en estado propuesta o en desarrollo'
      });
    }

    await trabajo.update({
      titulo: datos.titulo.trim(),
      linea: datos.linea.trim(),
      carrera: datos.carrera.trim(),
      resumen: datos.resumen.trim(),
      objetivos: (datos.objetivos || '').trim(),
      palabras: (datos.palabras || []).map((p) => String(p).trim()).filter(Boolean)
    });

    return res.json(trabajo);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo actualizar el trabajo' });
  }
};

// 5. Cambiar estado del trabajo con motivo obligatorio
export const cambiarEstadoTrabajo = async (req, res) => {
  try {
    const { estado, motivoEstado } = req.body || {};

    if (!ESTADOS_VALIDOS.includes(estado)) {
      return res.status(400).json({ error: 'Estado no válido' });
    }

    if (typeof motivoEstado !== 'string' || motivoEstado.trim().length < 5) {
      return res.status(400).json({
        error: 'Debe ingresar un motivo de cambio de estado (mínimo 5 caracteres)'
      });
    }

    const trabajo = await Trabajo.findByPk(req.params.id);
    if (!trabajo) {
      return res.status(404).json({ error: 'Trabajo no encontrado' });
    }

    if (trabajo.estado === estado) {
      return res.status(400).json({ error: 'El trabajo ya se encuentra en ese estado' });
    }

    const transiciones = {
      propuesta: ['en_desarrollo', 'desistido'],
      en_desarrollo: ['concluido', 'desistido'],
      concluido: [],
      desistido: []
    };

    if (!transiciones[trabajo.estado].includes(estado)) {
      return res.status(400).json({
        error: `No se puede pasar de '${trabajo.estado}' a '${estado}'`
      });
    }

    const esCierre = estado === 'concluido' || estado === 'desistido';
    await trabajo.update({
      estado,
      motivoEstado: motivoEstado.trim(),
      cerradoEn: esCierre ? new Date().toISOString().slice(0, 10) : trabajo.cerradoEn
    });

    return res.json(trabajo);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo cambiar el estado del trabajo' });
  }
};

// 6. Incorporar un integrante al equipo
export const agregarIntegrante = async (req, res) => {
  try {
    const { usuarioId } = req.body || {};
    if (!usuarioId) {
      return res.status(400).json({ error: 'Debe indicar el usuarioId del integrante' });
    }

    const resultado = await Trabajo.sequelize.transaction(async (transaction) => {
      const trabajo = await Trabajo.findByPk(req.params.id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });

      if (!trabajo) return { status: 404, error: 'Trabajo no encontrado' };
      if (!ESTADOS_VIGENTES.includes(trabajo.estado)) {
        return { status: 400, error: 'No se puede modificar el equipo de un trabajo cerrado' };
      }

      const cantidadActual = await TrabajoIntegrante.count({
        where: { trabajoId: trabajo.id },
        transaction
      });

      if (cantidadActual >= 3) {
        return { status: 400, error: 'El equipo ya alcanzó el máximo de 3 integrantes' };
      }

      const usuario = await Usuario.findByPk(usuarioId, { transaction });
      if (!usuario || usuario.rol !== 'estudiante') {
        return { status: 400, error: 'El usuario indicado no es un estudiante válido' };
      }

      const ocupado = await tieneTrabajoVigente(usuarioId, null, transaction);
      if (ocupado) {
        return {
          status: 400,
          error: 'El estudiante ya participa en otro trabajo vigente'
        };
      }

      await TrabajoIntegrante.create(
        { trabajoId: trabajo.id, usuarioId },
        { transaction }
      );

      return { ok: true };
    });

    if (resultado.error) {
      return res.status(resultado.status).json({ error: resultado.error });
    }

    return res.status(201).json({ ok: true, mensaje: 'Integrante incorporado al equipo' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo agregar al integrante' });
  }
};

// 7. Designar nuevo responsable del equipo
export const cambiarResponsable = async (req, res) => {
  try {
    const { id, usuarioId } = req.params;

    const trabajo = await Trabajo.findByPk(id);
    if (!trabajo) {
      return res.status(404).json({ error: 'Trabajo no encontrado' });
    }

    const miembro = await TrabajoIntegrante.findOne({
      where: { trabajoId: id, usuarioId }
    });

    if (!miembro) {
      return res.status(400).json({
        error: 'El usuario seleccionado no forma parte del equipo de este trabajo'
      });
    }

    await trabajo.update({ responsableId: usuarioId });
    return res.json({ ok: true, responsableId: trabajo.responsableId });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo actualizar el responsable' });
  }
};

// 8. Retirar a un integrante del equipo
export const retirarIntegrante = async (req, res) => {
  try {
    const { id, usuarioId } = req.params;

    const trabajo = await Trabajo.findByPk(id);
    if (!trabajo) {
      return res.status(404).json({ error: 'Trabajo no encontrado' });
    }

    if (String(trabajo.responsableId) === String(usuarioId)) {
      return res.status(400).json({
        error: 'No se puede retirar al responsable. Transfiera primero la responsabilidad.'
      });
    }

    const eliminados = await TrabajoIntegrante.destroy({
      where: { trabajoId: id, usuarioId }
    });

    if (!eliminados) {
      return res.status(404).json({ error: 'El integrante no pertenece a este trabajo' });
    }

    return res.json({ ok: true, mensaje: 'Integrante retirado del equipo' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo retirar al integrante' });
  }
};

// 9. Borrador del formulario (guardar, obtener y descartar)
export const obtenerBorrador = async (req, res) => {
  try {
    const borrador = await Borrador.findByPk(req.params.usuarioId);
    return res.json(borrador || null);
  } catch (error) {
    return res.status(500).json({ error: 'No se pudo recuperar el borrador' });
  }
};

export const guardarBorrador = async (req, res) => {
  try {
    const { usuarioId } = req.params;
    const datos = req.body || {};

    const [borrador] = await Borrador.upsert({ usuarioId, datos });
    return res.json(borrador);
  } catch (error) {
    return res.status(500).json({ error: 'No se pudo guardar el borrador' });
  }
};

export const eliminarBorrador = async (req, res) => {
  try {
    await Borrador.destroy({ where: { usuarioId: req.params.usuarioId } });
    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: 'No se pudo eliminar el borrador' });
  }
};