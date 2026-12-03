import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import { Solicitud, Trabajo } from '../models/relaciones.js';
import RepositoryBase from './RepositoryBase.js';

const repository = new RepositoryBase(Solicitud);

repository.findAll = async () => {
  try {
    return await Solicitud.findAll({
      order: [['fecha', 'DESC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findPendienteByTrabajo = async (trabajoId) => {
  try {
    return await Solicitud.findOne({
      where: { trabajoId: trabajoId, estado: 'pendiente' }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByAsesor = async (asesorId) => {
  try {
    return await Solicitud.findAll({
      where: { asesorId: asesorId },
      order: [['fecha', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByTrabajos = async (ids) => {
  try {
    if (!ids.length) return [];
    return await Solicitud.findAll({
      where: { trabajoId: { [Op.in]: ids } },
      order: [['fecha', 'DESC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

// Acepta la solicitud, retira las demás pendientes del trabajo y asigna el asesor (una sola transacción).
repository.aceptar = async ({ id, trabajoId, asesorId, fecha }) => {
  try {
    await sequelize.transaction(async (t) => {
      await Solicitud.update(
        { estado: 'aceptada', fechaResolucion: fecha },
        { where: { id: id }, transaction: t }
      );

      await Solicitud.update(
        { estado: 'retirada', fechaResolucion: fecha },
        { where: { trabajoId: trabajoId, estado: 'pendiente', id: { [Op.ne]: id } }, transaction: t }
      );

      await Trabajo.update(
        { asesorId: asesorId, estado: 'en_desarrollo' },
        { where: { id: trabajoId }, transaction: t }
      );
    });

    return await repository.findOne(id);
  } catch (error) {
    console.log(error);
    return null;
  }
}

export default repository;
