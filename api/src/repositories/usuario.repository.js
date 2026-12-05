import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import { Usuario, Estudiante, Asesor } from '../models/relaciones.js';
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
    return await Estudiante.findOne({
      where: { codigo: String(codigo).trim() }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
};

repository.findByIds = async (ids) => {
  try {
    if (!ids.length) return [];

    return await Usuario.findAll({
      where: {
        id: { [Op.in]: ids }
      },
      include: [{
        model: Asesor,
        as: 'asesor',
        required: false
      }]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
};

repository.findAsesoresActivos = async () => {
  try {
    return await Usuario.findAll({
      where: { rol: 'asesor', estado: 'activo' },
      include: [{
        model: Asesor,
        as: 'asesor',
        required: false
      }],
      order: [['apellidos', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
};

repository.findAsesorById = async (id) => {
  try {
    return await Usuario.findOne({
      where: {
        id,
        rol: 'asesor'
      },
      include: [{
        model: Asesor,
        as: 'asesor',
        required: false
      }]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
};

repository.findAllConAsesores = async () => {
  try {
    return await Usuario.findAll({
      include: [{
        model: Asesor,
        as: 'asesor',
        required: false
      }],
      order: [['rol', 'ASC'], ['apellidos', 'ASC']]
    });
  } catch (error) {
    console.log(error);
    return null;
  }
};

// Estudiantes activos cuyo nombre, apellido o código contiene el texto.
repository.searchEstudiantes = async (texto, excluirIds = []) => {
  try {
    const patron = `%${escaparLike(texto)}%`;

    const usuarios = await Usuario.findAll({
      attributes: ['id', 'nombres', 'apellidos'],
      where: {
        rol: 'estudiante',
        estado: 'activo',
        id: {
          [Op.notIn]: excluirIds.length ? excluirIds : ['__ninguno__']
        },
        [Op.or]: [
          sequelize.where(
            sequelize.fn(
              'concat',
              sequelize.col('Usuario.nombres'),
              ' ',
              sequelize.col('Usuario.apellidos')
            ),
            { [Op.iLike]: patron }
          ),
          { '$estudiante.codigo$': { [Op.iLike]: patron } }
        ]
      },
      include: [{
        model: Estudiante,
        as: 'estudiante',
        attributes: ['codigo', 'carrera', 'ciclo'],
        required: true
      }],
      order: [['apellidos', 'ASC']],
      limit: 20
    });

    // Mantiene la estructura que espera usuario.service.js.
    return usuarios.map((usuario) => {
      const u = usuario.get({ plain: true });

      return {
        id: u.id,
        nombres: u.nombres,
        apellidos: u.apellidos,
        codigo: u.estudiante.codigo,
        carrera: u.estudiante.carrera,
        ciclo: u.estudiante.ciclo
      };
    });

  } catch (error) {
    console.log(error);
    return null;
  }
};

export default repository;
