import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

// Tabla intermedia: integrantes de cada trabajo (equipo de 1 a 3 estudiantes).
const TrabajoIntegrante = sequelize.define('TrabajoIntegrante', {
  trabajoId: { 
    type: DataTypes.STRING, 
    primaryKey: true 
  },
  usuarioId: { 
    type: DataTypes.STRING, 
    primaryKey: true 
  },
}, {
  tableName: 'trabajo_integrantes',
  timestamps: true
})

export default TrabajoIntegrante;
