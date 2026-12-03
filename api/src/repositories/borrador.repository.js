import { Borrador } from '../models/relaciones.js';
import RepositoryBase from './RepositoryBase.js';

// La clave primaria del borrador es usuarioId (uno por estudiante), por eso se reemplazan las operaciones por id.
const repository = new RepositoryBase(Borrador);

repository.findOne = async (usuarioId) => {
  try {
    return await Borrador.findOne({
      where: { usuarioId: usuarioId }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

// Crea el borrador o lo reemplaza si el estudiante ya tenía uno.
repository.guardar = async (usuarioId, datos) => {
  try {
    await Borrador.upsert({ usuarioId: usuarioId, datos: datos });
    return await repository.findOne(usuarioId);
  } catch (error) {
    console.log(error);
    return null;
  }
}

repository.remove = async (usuarioId) => {
  try {
    return await Borrador.destroy({
      where: { usuarioId: usuarioId }
    });
  } catch (error) {
    console.log(error);
    return null;
  }
}

export default repository;
