import 'dotenv/config';
import app from './app.js';
import sequelize from './src/config/database.js';

async function main() {
  try {
    // Verificar la conexión con PostgreSQL.
    await sequelize.authenticate();

    console.log('Conexión con la base de datos establecida correctamente.');

    // Puerto configurable mediante variables de entorno.
    const PORT = process.env.PORT || 3005;

    app.listen(PORT, () => {
      console.log(`Aplicación ejecutándose en el puerto ${PORT}`);
    });

  } catch (error) {
    console.error('Error al iniciar la aplicación:', error);
    process.exitCode = 1;
  }
}

main();