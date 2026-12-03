import sequelize from '../config/database.js';
import Usuario from './usuario.model.js';
import Admin from './admin.model.js';
import Estudiante from './estudiante.model.js';
import Asesor from './asesor.model.js';
import Trabajo from './trabajo.model.js';
import TrabajoIntegrante from './trabajoIntegrante.model.js';
import Solicitud from './solicitud.model.js';
import Entregable from './entregable.model.js';
import Avance from './avance.model.js';
import Comentario from './comentario.model.js';
import Sustentacion from './sustentacion.model.js';
import SustentacionJurado from './sustentacionJurado.model.js';
import Invitacion from './invitacion.model.js';
import Borrador from './borrador.model.js';
import RecuperacionClave from './recuperacionClave.model.js';

// Relación Usuario - Admin
Usuario.hasOne(Admin, {
  foreignKey: 'idUsuario',
  as: 'admin',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});

Admin.belongsTo(Usuario, {
  foreignKey: 'idUsuario',
  as: 'usuario'
});

// Relación Usuario - Estudiante
Usuario.hasOne(Estudiante, {
  foreignKey: 'idUsuario',
  as: 'estudiante',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});

Estudiante.belongsTo(Usuario, {
  foreignKey: 'idUsuario',
  as: 'usuario'
});

// Relación Usuario - Asesor
Usuario.hasOne(Asesor, {
  foreignKey: 'idUsuario',
  as: 'asesor',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});

Asesor.belongsTo(Usuario, {
  foreignKey: 'idUsuario',
  as: 'usuario'
});

// Trabajo - Usuario
Trabajo.belongsToMany(Usuario, { through: TrabajoIntegrante, as: 'integrantes', foreignKey: 'trabajoId', otherKey: 'usuarioId' });
Usuario.belongsToMany(Trabajo, { through: TrabajoIntegrante, as: 'trabajos', foreignKey: 'usuarioId', otherKey: 'trabajoId' });
Trabajo.belongsTo(Usuario, { as: 'responsable', foreignKey: { name: 'responsableId', allowNull: false } });
Trabajo.belongsTo(Usuario, { as: 'asesor', foreignKey: { name: 'asesorId', allowNull: true }, onDelete: 'SET NULL' });
Usuario.hasMany(Trabajo, { as: 'trabajosAsesorados', foreignKey: 'asesorId' });

// Solicitudes de asesoría
Solicitud.belongsTo(Trabajo, { as: 'trabajo', foreignKey: { name: 'trabajoId', allowNull: false }, onDelete: 'CASCADE' });
Solicitud.belongsTo(Usuario, { as: 'asesor', foreignKey: { name: 'asesorId', allowNull: false } });
Trabajo.hasMany(Solicitud, { as: 'solicitudes', foreignKey: 'trabajoId' });

// Plan de entregables, avances y comentarios
Entregable.belongsTo(Trabajo, { as: 'trabajo', foreignKey: { name: 'trabajoId', allowNull: false }, onDelete: 'CASCADE' });
Trabajo.hasMany(Entregable, { as: 'entregables', foreignKey: 'trabajoId' });
Avance.belongsTo(Entregable, { as: 'entregable', foreignKey: { name: 'entregableId', allowNull: false }, onDelete: 'CASCADE' });
Entregable.hasMany(Avance, { as: 'avances', foreignKey: 'entregableId' });
Comentario.belongsTo(Avance, { as: 'avance', foreignKey: { name: 'avanceId', allowNull: false }, onDelete: 'CASCADE' });
Avance.hasMany(Comentario, { as: 'comentarios', foreignKey: 'avanceId' });
Comentario.belongsTo(Usuario, { as: 'autor', foreignKey: { name: 'autorId', allowNull: false } });

// Sustentaciones y jurado
Sustentacion.belongsTo(Trabajo, { as: 'trabajo', foreignKey: { name: 'trabajoId', allowNull: false, unique: true }, onDelete: 'CASCADE' });
Trabajo.hasOne(Sustentacion, { as: 'sustentacion', foreignKey: 'trabajoId' });
Sustentacion.belongsToMany(Usuario, { through: SustentacionJurado, as: 'jurado', foreignKey: 'sustentacionId', otherKey: 'usuarioId' });
Usuario.belongsToMany(Sustentacion, { through: SustentacionJurado, as: 'sustentacionesComoJurado', foreignKey: 'usuarioId', otherKey: 'sustentacionId' });
Sustentacion.belongsTo(Usuario, { as: 'presidente', foreignKey: { name: 'presidenteId', allowNull: true } });

// Otros
RecuperacionClave.belongsTo(Usuario, { as: 'usuario', foreignKey: { name: 'usuarioId', allowNull: false }, onDelete: 'CASCADE' });
Borrador.belongsTo(Usuario, { as: 'usuario', foreignKey: { name: 'usuarioId', allowNull: false }, onDelete: 'CASCADE' });
Usuario.hasOne(Borrador, { as: 'borrador', foreignKey: 'usuarioId' });


export { sequelize, Usuario, Estudiante, Asesor, Admin, Trabajo, TrabajoIntegrante, Solicitud, Entregable, Avance, Comentario, Sustentacion, SustentacionJurado, Invitacion, Borrador, RecuperacionClave }
