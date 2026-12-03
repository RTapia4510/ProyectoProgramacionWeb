import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import { Avance, Comentario } from '../models/relaciones.js';
import RepositoryBase from './RepositoryBase.js';

const repository = new RepositoryBase(Avance);

const includeComentarios = [
  { model: Comentario, as: 'comentarios', required: false }
]

repository.findAll = async () => {
  try {
    return await Avance.findAll({
      include: includeComentarios,
      order: [['entregableId', 'ASC'], ['version', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findOne = async (id) => {
  try {
    return await Avance.findOne({
      where: { id: id },
      include: includeComentarios
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByEntregable = async (entregableId) => {
  try {
    return await Avance.findAll({
      where: { entregableId: entregableId },
      include: includeComentarios,
      order: [['version', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByEntregables = async (ids) => {
  try {
    if (!ids.length) return [];
    return await Avance.findAll({
      where: { entregableId: { [Op.in]: ids } },
      include: includeComentarios,
      order: [['entregableId', 'ASC'], ['version', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

// Registra la decisión del asesor y, si hay comentario, lo guarda junto con ella (una sola transacción).
repository.revisar = async ({ avanceId, decision, fechaRevision, comentario }) => {
  try {
    await sequelize.transaction(async (t) => {
      await Avance.update(
        { estado: decision, fechaRevision: fechaRevision },
        { where: { id: avanceId }, transaction: t }
      );

      if (comentario)
        await Comentario.create({ ...comentario, avanceId: avanceId }, { transaction: t });
    });

    return await repository.findOne(avanceId);
  } catch (error) {
    console.log(error);
    return null;
  }
}

export default repository;
