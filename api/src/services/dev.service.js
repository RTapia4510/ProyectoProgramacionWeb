// Utilidades de desarrollo: vuelve a cargar los datos de ejemplo (deshabilitado salvo PERMITIR_REINICIO_DEMO=true).
import { sembrar } from '../seeders/sembrar.js';
import { prohibido } from '../utils/errores.js';

export async function reiniciarDatosDemo() {
  if (process.env.NODE_ENV === 'production' || process.env.PERMITIR_REINICIO_DEMO !== 'true') throw prohibido('El reinicio de datos de demostración está deshabilitado.');
  const resultado = await sembrar({ reset: true });
  return { mensaje: 'Datos de demostración restablecidos.', resumen: resultado.resumen };
}
