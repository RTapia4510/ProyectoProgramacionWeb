import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// Tabla intermedia: integrantes de cada trabajo (equipo de 1 a 3 estudiantes).
const TrabajoIntegrante = sequelize.define('TrabajoIntegrante', {
  trabajoId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    references: { model: 'trabajos', key: 'id' }
  },
  usuarioId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    references: { model: 'usuarios', key: 'id' }
  }
}, {
  tableName: 'trabajo_integrantes',
  timestamps: true
});

export default TrabajoIntegrante;