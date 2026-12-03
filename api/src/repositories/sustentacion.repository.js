import { Op, Sequelize } from 'sequelize';
import sequelize from '../config/database.js';
import { Sustentacion, SustentacionJurado, Usuario } from '../models/relaciones.js';
import RepositoryBase from './RepositoryBase.js';

const repository = new RepositoryBase(Sustentacion);

// El jurado se carga solo con ids; el modelo lo expone con sustentacion.idsJurado().
const includeJurado = [
  { model: Usuario, as: 'jurado', attributes: ['id'], through: { attributes: [] } }
]

repository.findAll = async (filtros = {}) => {
  try {
    return await Sustentacion.findAll({
      where: filtros,
      include: includeJurado,
      order: [['fecha', 'ASC'], ['hora', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findOne = async (id) => {
  try {
    return await Sustentacion.findOne({
      where: { id: id },
      include: includeJurado
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByTrabajo = async (trabajoId) => {
  try {
    return await Sustentacion.findOne({
      where: { trabajoId: trabajoId },
      include: includeJurado
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByTrabajos = async (ids) => {
  try {
    if (!ids.length) return [];
    return await repository.findAll({ trabajoId: { [Op.in]: ids } });
  } catch (error) {
    console.log(error);
    return null;
  }
}

// Sustentación que ya ocupa esa sala a esa fecha y hora (opcionalmente excluyendo una).
repository.findOcupacion = async (fecha, hora, sala, excluirId = null) => {
  try {
    return await Sustentacion.findOne({
      where: { fecha, hora, sala, ...(excluirId ? { id: { [Op.ne]: excluirId } } : {}) }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findDelDia = async (fecha, excluirId = null) => {
  try {
    return await Sustentacion.findAll({
      where: { fecha, ...(excluirId ? { id: { [Op.ne]: excluirId } } : {}) }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByIds = async (ids) => {
  try {
    if (!ids.length) return [];
    return await repository.findAll({ id: { [Op.in]: ids } });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByJurado = async (usuarioId) => {
  try {
    const filas = await SustentacionJurado.findAll({ where: { usuarioId: usuarioId }, raw: true });
    return await repository.findByIds(filas.map((f) => f.sustentacionId));
  } catch (error) {
    console.log(error);
    return null;
  }
}

// Reemplaza los miembros del jurado y fija al presidente (una sola transacción).
repository.updateJurado = async (id, usuariosIds, presidenteId) => {
  try {
    await sequelize.transaction(async (t) => {
      await SustentacionJurado.destroy({ where: { sustentacionId: id }, transaction: t });

      await SustentacionJurado.bulkCreate(
        usuariosIds.map((usuarioId) => ({ sustentacionId: id, usuarioId })),
        { transaction: t }
      );

      await Sustentacion.update({ presidenteId: presidenteId }, { where: { id: id }, transaction: t });
    });

    return await repository.findOne(id);
  } catch (error) {
    console.log(error);
    return null;
  }
}

// { usuarioId: cantidad de sustentaciones como jurado }
repository.countJuradoPorUsuario = async () => {
  try {
    const filas = await SustentacionJurado.findAll({
      attributes: ['usuarioId', [Sequelize.fn('count', Sequelize.col('sustentacionId')), 'n']],
      group: ['usuarioId'],
      raw: true
    });
    return Object.fromEntries(filas.map((f) => [f.usuarioId, Number(f.n)]));
  } catch (error) {
    console.log(error);
    return null;
  }
}

export default repository;
