// Datos del sistema: snapshot que entrega la API y utilidades para refrescarlo.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { snapshotApi } from '../api/servicios.jsx';
import { fijarHoy } from '../services/dates.jsx';
import { useAuth } from './AuthContext.jsx';

const Ctx = createContext(null);
export const useData = () => useContext(Ctx);

const VACIO = {
  usuarios: [],
  trabajos: [],
  solicitudes: [],
  entregables: [],
  avances: [],
  sustentaciones: [],
  invitaciones: [],
  borradores: {},
};

export function DataProvider({ children }) {
  const { sesionActiva, cargandoSesion } = useAuth();

  const [db, setDb] = useState(VACIO);
  const [me, setMe] = useState(null);
  const [cargadoPara, setCargadoPara] = useState(undefined);
  const [errorDatos, setErrorDatos] = useState('');

  // Obtiene el snapshot correspondiente al usuario o visitante.
  const refresh = useCallback(async () => {
    const r = await snapshotApi.obtener();

    if (r.ok) {
      fijarHoy(r.hoy);
      setDb({ ...VACIO, ...r.db });
      setMe(r.me);
      setErrorDatos('');
    } else {
      setErrorDatos(r.error);
    }

    return r;
  }, []);

  // Recarga los datos cuando cambia el estado de autenticación.
  useEffect(() => {
    if (cargandoSesion) return;

    let vigente = true;

    const cargarDatos = async () => {
      // Evita conservar información privada después del logout.
      if (!sesionActiva) {
        setDb(VACIO);
        setMe(null);
      }

      await refresh();

      if (vigente) {
        setCargadoPara(sesionActiva);
      }
    };

    cargarDatos();

    return () => {
      vigente = false;
    };
  }, [sesionActiva, cargandoSesion, refresh]);

  // Ejecuta una operación y actualiza el snapshot si tuvo éxito.
  const mutar = useCallback(async (promesa) => {
    const r = await promesa;

    if (r.ok) {
      await refresh();
    }

    return r;
  }, [refresh]);

  const cargando =
    cargandoSesion || cargadoPara !== sesionActiva;

  return (
    <Ctx.Provider
      value={{
        db,
        me,
        cargando,
        errorDatos,
        refresh,
        mutar,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
