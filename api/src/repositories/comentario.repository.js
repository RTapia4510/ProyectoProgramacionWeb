import { Comentario } from '../models/index.js';
import RepositoryBase from './RepositoryBase.js';

// CRUD básico: los comentarios se crean con create({ avanceId, autorId, rol, texto, fecha }).
const repository = new RepositoryBase(Comentario);

export default repository;
