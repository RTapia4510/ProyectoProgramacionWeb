// Asesores y asignación: solicitudes de asesoría, término de la asesoría y ficha del asesor.
import { createContext, useContext } from 'react';
import { asesoresApi, solicitudesApi, trabajosApi } from '../api/servicios.jsx';
import { useData } from './DataContext.jsx';

const Ctx = createContext(null);
export const useAsesoria = () => useContext(Ctx);

export function AsesoriaProvider({ children }) {
  const { mutar } = useData();
  const value = {
    requestAdvisor: (trabajoId, asesorId, mensaje) => mutar(solicitudesApi.crear({ trabajoId, asesorId, mensaje })),
    withdrawRequest: (id) => mutar(solicitudesApi.retirar(id)),
    resolveRequest: (id, aceptar, motivo = '') => mutar(aceptar ? solicitudesApi.aceptar(id) : solicitudesApi.rechazar(id, { motivo })),
    endAdvisory: (trabajoId, motivo) => mutar(trabajosApi.terminarAsesoria(trabajoId, { motivo })),
    // `id` se conserva por compatibilidad: la API actualiza la ficha del asesor de la sesión.
    updateAdvisorProfile: (_id, ficha) => mutar(asesoresApi.actualizarFicha(ficha)),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
