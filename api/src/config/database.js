import 'dotenv/config';
import Sequelize from 'sequelize';
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error('Falta la variable de entorno DATABASE_URL');
}

const sequelize = new Sequelize(url, {
  dialect: 'postgres',
  dialectModule: pg,
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: false,
    },
  },
});

export default sequelize;