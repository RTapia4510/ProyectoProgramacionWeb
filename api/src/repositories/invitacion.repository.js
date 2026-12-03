import { Invitacion } from '../models/relaciones.js';
import RepositoryBase from './RepositoryBase.js';

const repository = new RepositoryBase(Invitacion);

repository.findAll = async () => {
  try {
    return await Invitacion.findAll({
      order: [['fecha', 'DESC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findPendienteByToken = async (token) => {
  try {
    return await Invitacion.findOne({
      where: { token: token, estado: 'pendiente' }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findPendienteByEmail = async (email) => {
  try {
    return await Invitacion.findOne({
      where: { email: email, estado: 'pendiente' }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

export default repository;
