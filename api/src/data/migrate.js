// Migración: crea las tablas y migra los datos de ejemplo a PostgreSQL.
//   npm run migrate          → crea las tablas que falten y carga los datos solo si la base está vacía
//   npm run migrate:reset    → BORRA todas las tablas del modelo, las vuelve a crear y recarga los datos
import { pathToFileURL } from 'node:url';
import sequelize from '../config/database.js';
import { sembrar } from '../seeders/sembrar.js';

export async function migrar({ reset = false } = {}) {
  await sequelize.authenticate();
  console.log(reset ? '↻ Reiniciando el esquema y los datos…' : '→ Sincronizando el esquema…');
  return sembrar({ reset });
}

const esEjecucionDirecta = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (esEjecucionDirecta) {
  try {
    const resultado = await migrar({ reset: process.argv.includes('--reset') });
    if (resultado.omitido) console.log(`• ${resultado.motivo}`);
    else console.log('✔ Migración completada:', resultado.resumen);
    console.log('Cuentas de ejemplo (contraseña Demo1234): rquispe@aloe.ulima.edu.pe · mquispe@ulima.edu.pe · cvelasquez@ulima.edu.pe');
  } catch (error) {
    console.error('✘ La migración falló:', error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}
