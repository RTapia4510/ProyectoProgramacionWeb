// Plan de entregables, avances (versiones), revisión del asesor y comentarios.
import { createContext, useContext } from 'react';
import { avancesApi, entregablesApi } from '../api/servicios.jsx';
import { useData } from './DataContext.jsx';

const Ctx = createContext(null);
export const useEntregables = () => useContext(Ctx);

export function EntregablesProvider({ children }) {
  const { mutar } = useData();
  const value = {
    addEntregable: (trabajoId, datos) => mutar(entregablesApi.agregar(trabajoId, datos)),
    updateEntregable: (id, datos) => mutar(entregablesApi.actualizar(id, datos)),
    deleteEntregable: (id) => mutar(entregablesApi.eliminar(id)),
    applyTemplate: (trabajoId) => mutar(entregablesApi.plantilla(trabajoId)),
    addAvance: (entregableId, datos) => mutar(entregablesApi.registrarAvance(entregableId, datos)),
    // El autor sale de la sesión en el servidor; `_autorId` se conserva por compatibilidad.
    reviewAvance: (avanceId, decision, comentario, _autorId) => mutar(avancesApi.revisar(avanceId, { decision, comentario })),
    addComment: (avanceId, texto) => mutar(avancesApi.comentar(avanceId, { texto })),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
