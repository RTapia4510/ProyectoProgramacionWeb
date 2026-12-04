import Sequelize from 'sequelize';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const hostname = process.env.DB_HOST || 'localhost';
const username = process.env.DB_USER || 'postgres';
const password = process.env.DB_PASSWORD || '1234';
const database = process.env.DB_NAME || 'proyecto_web';
const port = Number(process.env.DB_PORT) || 5432;
const dialect = 'postgres';

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect,
      dialectModule: pg,
      logging: false,
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: false
        }
      }
    })
  : new Sequelize(database, username, password, {
      host: hostname,
      port,
      dialect,
      dialectModule: pg,
      logging: false
    });

export default sequelize;