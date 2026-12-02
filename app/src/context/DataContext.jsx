// Datos del sistema: foto (snapshot) que entrega la API según el rol, y utilidades para refrescarla tras cada escritura.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { snapshotApi } from '../api/servicios.jsx';
import { fijarHoy } from '../services/dates.jsx';
import { useAuth } from './AuthContext.jsx';

const Ctx = createContext(null);
export const useData = () => useContext(Ctx);

const VACIO = { usuarios: [], trabajos: [], solicitudes: [], entregables: [], avances: [], sustentaciones: [], invitaciones: [], borradores: {} };

export function DataProvider({ children }) {
  const { token, logout } = useAuth();
  const [db, setDb] = useState(VACIO);
  const [me, setMe] = useState(null);
  const [cargadoPara, setCargadoPara] = useState(undefined); // token para el que ya se cargaron los datos
  const [errorDatos, setErrorDatos] = useState('');

  const refresh = useCallback(async () => {
    const r = await snapshotApi.obtener();
    if (r.status === 401 || (r.ok && token && !r.me)) { logout(); return r; } // token vencido o inválido: se cierra la sesión
    if (r.ok) { fijarHoy(r.hoy); setDb({ ...VACIO, ...r.db }); setMe(r.me); setErrorDatos(''); } else setErrorDatos(r.error);
    return r;
  }, [logout, token]);

  // Se vuelve a cargar al iniciar o cerrar sesión (cambia el token).
  useEffect(() => {
    let vigente = true;
    (async () => { await refresh(); if (vigente) setCargadoPara(token ?? null); })();
    return () => { vigente = false; };
  }, [token, refresh]);

  // Ejecuta una operación de escritura y, si salió bien, recarga los datos para que la interfaz refleje el nuevo estado.
  const mutar = useCallback(async (promesa) => {
    const r = await promesa;
    if (r.ok) await refresh();
    return r;
  }, [refresh]);

  const cargando = cargadoPara !== (token ?? null);
  return <Ctx.Provider value={{ db, me, cargando, errorDatos, refresh, mutar }}>{children}</Ctx.Provider>;
}
