import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// Tabla intermedia: miembros del jurado de cada sustentación.
const SustentacionJurado = sequelize.define('SustentacionJurado', {
  sustentacionId: { 
    type: DataTypes.INTEGER, 
    primaryKey: true,
    references: { model: 'sustentaciones', key: 'id' }
  },
  usuarioId: {
    type: DataTypes.INTEGER, 
    primaryKey: true,
    references: { model: 'usuarios', key: 'id' }
  },
}, {
  tableName: 'sustentacion_jurado',
  timestamps: true
});

export default SustentacionJurado;