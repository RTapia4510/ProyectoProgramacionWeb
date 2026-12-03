import { Op, Sequelize } from 'sequelize';
import sequelize from '../config/database.js';
import { Trabajo, TrabajoIntegrante, Usuario, Solicitud, Borrador } from '../models/relaciones.js';
import RepositoryBase from './RepositoryBase.js';
import { ESTADOS_VIGENTES } from '../config/catalogos.js';

const repository = new RepositoryBase(Trabajo);

// Los integrantes se cargan solo con su id; el modelo los expone con trabajo.idsIntegrantes().
const includeIntegrantes = [
  { model: Usuario, as: 'integrantes', attributes: ['id'], through: { attributes: [] } }
]

repository.findAll = async (filtros = {}) => {
  try {
    return await Trabajo.findAll({
      where: filtros,
      include: includeIntegrantes,
      order: [['codigo', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findOne = async (id) => {
  try {
    return await Trabajo.findOne({
      where: { id: id },
      include: includeIntegrantes
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByIds = async (ids) => {
  try {
    if (!ids.length) return [];
    return await Trabajo.findAll({
      where: { id: { [Op.in]: ids } },
      include: includeIntegrantes,
      order: [['codigo', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByEstudiante = async (usuarioId) => {
  try {
    const filas = await TrabajoIntegrante.findAll({
      where: { usuarioId: usuarioId },
      attributes: ['trabajoId'],
      raw: true
    });
    return await repository.findByIds(filas.map((f) => f.trabajoId));
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByAsesor = async (asesorId) => {
  try {
    return await Trabajo.findAll({
      where: { asesorId: asesorId },
      include: includeIntegrantes,
      order: [['codigo', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

// Trabajo vigente (propuesta o en desarrollo) en el que ya participa el estudiante.
repository.findVigenteByEstudiante = async (usuarioId, excluirTrabajoId = null) => {
  try {
    const filas = await TrabajoIntegrante.findAll({
      where: { usuarioId: usuarioId },
      attributes: ['trabajoId'],
      raw: true
    });
    const ids = filas.map((f) => f.trabajoId).filter((id) => id !== excluirTrabajoId);
    if (!ids.length) return null;
    return await Trabajo.findOne({
      where: { id: { [Op.in]: ids }, estado: { [Op.in]: ESTADOS_VIGENTES } }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

// [{ usuarioId, trabajo }] de los estudiantes indicados que participan en un trabajo vigente.
repository.findVigentesByEstudiantes = async (usuarioIds) => {
  try {
    if (!usuarioIds.length) return [];
    const filas = await TrabajoIntegrante.findAll({
      where: { usuarioId: { [Op.in]: usuarioIds } },
      raw: true
    });
    const trabajos = await Trabajo.findAll({
      where: {
        id: { [Op.in]: [...new Set(filas.map((f) => f.trabajoId))] },
        estado: { [Op.in]: ESTADOS_VIGENTES }
      }
    });
    const porId = Object.fromEntries(trabajos.map((t) => [t.id, t]));
    return filas.filter((f) => porId[f.trabajoId]).map((f) => ({ usuarioId: f.usuarioId, trabajo: porId[f.trabajoId] }));
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.getSiguienteNumero = async () => {
  try {
    const filas = await Trabajo.findAll({ attributes: ['codigo'], raw: true });
    return Math.max(0, ...filas.map((f) => parseInt(f.codigo.split('-').pop(), 10) || 0)) + 1;
  } catch (error) {
    console.log(error);
    return null;
  }
}

// Registra el trabajo con su equipo y descarta el borrador del estudiante, todo en una transacción.
repository.createConEquipo = async ({ datos, integrantes, borradorUsuarioId }) => {
  try {
    const trabajoId = await sequelize.transaction(async (t) => {
      const trabajo = await Trabajo.create(datos, { transaction: t });

      await TrabajoIntegrante.bulkCreate(
        integrantes.map((usuarioId) => ({ trabajoId: trabajo.id, usuarioId })),
        { transaction: t }
      );

      if (borradorUsuarioId)
        await Borrador.destroy({ where: { usuarioId: borradorUsuarioId }, transaction: t });

      return trabajo.id;
    });

    return await repository.findOne(trabajoId);
  } catch (error) {
    console.log(error);
    return null;
  }
}

// Cambia el estado del trabajo; si se indica fechaRetiro, también retira sus solicitudes pendientes.
repository.updateEstado = async (id, datos, fechaRetiro = null) => {
  try {
    await sequelize.transaction(async (t) => {
      await Trabajo.update(datos, { where: { id: id }, transaction: t });

      if (fechaRetiro)
        await Solicitud.update(
          { estado: 'retirada', fechaResolucion: fechaRetiro },
          { where: { trabajoId: id, estado: 'pendiente' }, transaction: t }
        );
    });

    return await repository.findOne(id);
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.addIntegrante = async (trabajoId, usuarioId) => {
  try {
    return await TrabajoIntegrante.create({ trabajoId, usuarioId });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.removeIntegrante = async (trabajoId, usuarioId) => {
  try {
    return await TrabajoIntegrante.destroy({ where: { trabajoId, usuarioId } });
  } catch (error) {
    console.log(error);
    return null;
  }
}

// { asesorId: cantidad de trabajos a cargo } sin contar los desistidos (base del cupo).
repository.countByAsesor = async () => {
  try {
    const filas = await Trabajo.findAll({
      attributes: ['asesorId', [Sequelize.fn('count', Sequelize.col('id')), 'n']],
      where: { asesorId: { [Op.ne]: null }, estado: { [Op.ne]: 'desistido' } },
      group: ['asesorId'],
      raw: true
    });
    return Object.fromEntries(filas.map((f) => [f.asesorId, Number(f.n)]));
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.countACargo = async (asesorId) => {
  try {
    return await Trabajo.count({
      where: { asesorId: asesorId, estado: { [Op.ne]: 'desistido' } }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

export default repository;
