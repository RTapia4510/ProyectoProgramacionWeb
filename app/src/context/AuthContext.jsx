// Sesión: inicio y cierre de sesión, registros, recuperación de contraseña e invitaciones de coordinador.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, devApi } from '../api/servicios.jsx';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [sesionActiva, setSesionActiva] = useState(false);
  const [usuarioSesion, setUsuarioSesion] = useState(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);

  // Recupera la sesión existente al cargar la aplicación.
  useEffect(() => {
    let vigente = true;

    const verificarSesion = async () => {
      const r = await authApi.yo();
      if (!vigente) return;
      if (r.ok && r.user) {
        setUsuarioSesion(r.user);
        setSesionActiva(true);
      } else {
        setUsuarioSesion(null);
        setSesionActiva(false);
      }

      setCargandoSesion(false);
    };
    verificarSesion();

    return () => {
      vigente = false;
    };
  }, []);

  // Inicio de sesión.
  const login = useCallback(async (email, password) => {
    const r = await authApi.login({ email, password });

    if (r.ok && r.user) {
      setUsuarioSesion(r.user);
      setSesionActiva(true);
    }

    return r;
  }, []);

  // Cierre de sesión.
  const logout = useCallback(async () => {
    const r = await authApi.logout();

    setUsuarioSesion(null);
    setSesionActiva(false);

    return r;
  }, []);

  const value = {
    sesionActiva,
    usuarioSesion,
    cargandoSesion,
    login,
    logout,

    registerStudent: (datos) =>
      authApi.registrarEstudiante(datos),

    registerAdvisor: (datos) =>
      authApi.registrarAsesor(datos),

    requestPasswordReset: (email) =>
      authApi.solicitarRecuperacion(email),

    resetPassword: (tokenRecuperacion, password) =>
      authApi.restablecerPassword(tokenRecuperacion, password),

    fetchInvitation: (tokenInvitacion) =>
      authApi.consultarInvitacion(tokenInvitacion),

    acceptInvitation: (tokenInvitacion, password) =>
      authApi.registrarCoordinador(tokenInvitacion, password),

    // Solo desarrollo.
    resetDemo: async () => {
      const r = await devApi.reiniciar();

      if (r.ok) await logout();

      return r;
    },
  };

  return (
    <Ctx.Provider value={value}>
      {children}
    </Ctx.Provider>
  );
}

