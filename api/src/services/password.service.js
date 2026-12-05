import bcrypt from 'bcryptjs';

// Generación del hash de la contraseña
export const generarPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

// Verificación de contraseñas
export const verificarPassword = async (plano, guardado) => {
  if (typeof plano !== 'string' ||
      typeof guardado !== 'string') {
    return false;
  }

  return await bcrypt.compare(plano, guardado);
};
