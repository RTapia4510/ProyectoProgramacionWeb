import { Op } from 'sequelize';
import { Entregable } from '../models/relaciones.js';
import RepositoryBase from './RepositoryBase.js';

const repository = new RepositoryBase(Entregable);

repository.findByTrabajo = async (trabajoId) => {
  try {
    return await Entregable.findAll({
      where: { trabajoId: trabajoId },
      order: [['orden', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByTrabajos = async (ids) => {
  try {
    if (!ids.length) return [];
    return await Entregable.findAll({
      where: { trabajoId: { [Op.in]: ids } },
      order: [['trabajoId', 'ASC'], ['orden', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.maxOrden = async (trabajoId) => {
  try {
    return (await Entregable.max('orden', { where: { trabajoId: trabajoId } })) || 0;
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.createVarios = async (entregables) => {
  try {
    return await Entregable.bulkCreate(entregables);
  } catch (error) {
    console.log(error);
    return null;
  }
}

export default repository;
