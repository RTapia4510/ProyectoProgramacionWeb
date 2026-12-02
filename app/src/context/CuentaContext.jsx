// Cuenta propia: edición de perfil y cambio de contraseña.
import { createContext, useContext } from 'react';
import { usuariosApi } from '../api/servicios.jsx';
import { useData } from './DataContext.jsx';

const Ctx = createContext(null);
export const useCuenta = () => useContext(Ctx);

export function CuentaProvider({ children }) {
  const { mutar } = useData();
  const value = {
    // `id` se conserva por compatibilidad: la API siempre actúa sobre el usuario de la sesión.
    updateUser: (_id, cambios) => mutar(usuariosApi.actualizarPerfil(cambios)),
    changePassword: (_id, actual, nueva) => usuariosApi.cambiarPassword({ actual, nueva }),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
