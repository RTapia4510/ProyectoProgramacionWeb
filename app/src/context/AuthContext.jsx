// Sesión: inicio y cierre de sesión, registros, recuperación de contraseña e invitaciones de coordinador.
import { createContext, useCallback, useContext, useState } from 'react';
import { fijarToken, obtenerToken } from '../api/cliente.jsx';
import { authApi, devApi } from '../api/servicios.jsx';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => obtenerToken());
  const [usuarioSesion, setUsuarioSesion] = useState(null); // usuario devuelto al iniciar sesión (hasta que llegue la foto de datos)

  const login = useCallback(async (email, password) => {
    const r = await authApi.login({ email, password });
    if (r.ok) { fijarToken(r.token); setUsuarioSesion(r.user); setToken(r.token); }
    return r;
  }, []);

  const logout = useCallback(() => { fijarToken(null); setUsuarioSesion(null); setToken(null); }, []);

  const value = {
    token, usuarioSesion, login, logout,
    registerStudent: (datos) => authApi.registrarEstudiante(datos),
    registerAdvisor: (datos) => authApi.registrarAsesor(datos),
    requestPasswordReset: (email) => authApi.solicitarRecuperacion(email),
    resetPassword: (tokenRecuperacion, password) => authApi.restablecerPassword(tokenRecuperacion, password),
    fetchInvitation: (tokenInvitacion) => authApi.consultarInvitacion(tokenInvitacion),
    acceptInvitation: (tokenInvitacion, password) => authApi.registrarCoordinador(tokenInvitacion, password),
    // Solo desarrollo: el servidor vuelve a cargar los datos de ejemplo (si PERMITIR_REINICIO_DEMO=true).
    resetDemo: async () => { const r = await devApi.reiniciar(); if (r.ok) logout(); return r; },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
