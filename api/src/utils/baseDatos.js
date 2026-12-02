// Los repositorios devuelven null cuando una consulta falla (el detalle ya se registró en consola).
// Estas utilidades convierten ese null en un error 500 claro cuando el servicio no puede continuar sin el dato.
import { ErrorHttp } from './errores.js';

export const requerir = (valor, mensaje = 'No se pudo completar la operación en la base de datos.') => {
  if (valor === null || valor === undefined) throw new ErrorHttp(500, mensaje);
  return valor;
};

// repository.update(entity, id) no devuelve el registro: se actualiza y luego se vuelve a leer con findOne(id).
export const actualizarYObtener = async (repository, id, datos) => {
  requerir(await repository.update(datos, id));
  return requerir(await repository.findOne(id), 'No se encontró el registro actualizado.');
};
