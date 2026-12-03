import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import { Usuario } from '../models/relaciones.js';
import RepositoryBase from './RepositoryBase.js';

const repository = new RepositoryBase(Usuario);

const escaparLike = (texto) => texto.replace(/[\\%_]/g, (c) => `\\${c}`);

repository.findAll = async () => {
  try {
    return await Usuario.findAll({
      order: [['rol', 'ASC'], ['apellidos', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByEmail = async (email) => {
  try {
    return await Usuario.findOne({
      where: { email: String(email).trim().toLowerCase() }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByCodigo = async (codigo) => {
  try {
    return await Usuario.findOne({
      where: { codigo: codigo }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findByIds = async (ids) => {
  try {
    if (!ids.length) return [];
    return await Usuario.findAll({
      where: { id: { [Op.in]: ids } }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.findAsesoresActivos = async () => {
  try {
    return await Usuario.findAll({
      where: { rol: 'asesor', estado: 'activo' },
      order: [['apellidos', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

// Estudiantes activos cuyo nombre, apellido o código contiene el texto (excluye los ids indicados).
repository.searchEstudiantes = async (texto, excluirIds = []) => {
  try {
    const patron = `%${escaparLike(texto)}%`;
    return await Usuario.findAll({
      where: {
        rol: 'estudiante',
        estado: 'activo',
        id: { [Op.notIn]: excluirIds.length ? excluirIds : ['__ninguno__'] },
        [Op.or]: [
          sequelize.where(sequelize.fn('concat', sequelize.col('nombres'), ' ', sequelize.col('apellidos')), { [Op.iLike]: patron }),
          { codigo: { [Op.iLike]: patron } }
        ]
      },
      order: [['apellidos', 'ASC']],
      limit: 20
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

export default repository;
