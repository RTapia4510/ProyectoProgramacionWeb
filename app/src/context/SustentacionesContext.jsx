// Sustentaciones: programación, reprogramación, jurado y acta.
import { createContext, useContext } from 'react';
import { sustentacionesApi } from '../api/servicios.jsx';
import { useData } from './DataContext.jsx';

const Ctx = createContext(null);
export const useSustentaciones = () => useContext(Ctx);

export function SustentacionesProvider({ children }) {
  const { mutar } = useData();
  const value = {
    programSust: (datos) => mutar(sustentacionesApi.programar(datos)),
    rescheduleSust: (id, datos) => mutar(sustentacionesApi.reprogramar(id, datos)),
    setJury: (id, jurado, presidenteId) => mutar(sustentacionesApi.fijarJurado(id, { jurado, presidenteId })),
    registerActa: (id, acta, borrador) => mutar(sustentacionesApi.registrarActa(id, { ...acta, borrador: !!borrador })),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
