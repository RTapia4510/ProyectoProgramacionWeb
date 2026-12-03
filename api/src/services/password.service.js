// Verificación de contraseñas
export const verificarPassword = (plano, guardado) => {
  return typeof plano === 'string' &&
         typeof guardado === 'string' &&
         plano === guardado;
};
