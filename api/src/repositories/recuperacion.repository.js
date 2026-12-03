import { Op } from 'sequelize';
import { RecuperacionClave } from '../models/relaciones.js';
import RepositoryBase from './RepositoryBase.js';

const repository = new RepositoryBase(RecuperacionClave);

// Token de recuperación que no se ha usado y no ha vencido.
repository.findVigente = async (token) => {
  try {
    return await RecuperacionClave.findOne({
      where: { token: token, usado: false, expiraEn: { [Op.gt]: new Date() } }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

export default repository;
