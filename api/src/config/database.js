import Sequelize from 'sequelize';
import pg from 'pg';

const url =
  process.env.DATABASE_URL ||
  'postgresql://neondb_owner:npg_FXs7SbDEZmR3@ep-restless-wind-b6w4n8ym.c-2.sa-east-1.aws.neon.tech/neondb?sslmode=require';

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