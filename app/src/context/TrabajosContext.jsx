// Trabajo de fin de carrera: registro, ficha, estado, equipo y borrador.
import { createContext, useContext } from 'react';
import { trabajosApi, usuariosApi } from '../api/servicios.jsx';
import { useData } from './DataContext.jsx';

const Ctx = createContext(null);
export const useTrabajos = () => useContext(Ctx);

// Función estable (no depende del estado) para poder usarla como dependencia de efectos.
const searchStudents = (texto) => usuariosApi.buscarEstudiantes(texto);

export function TrabajosProvider({ children }) {
  const { mutar } = useData();
  const value = {
    createWork: (ficha) => mutar(trabajosApi.crear(ficha)),
    saveDraft: (_estudianteId, ficha) => trabajosApi.guardarBorrador(ficha),
    updateWork: (id, ficha) => mutar(trabajosApi.actualizar(id, ficha)),
    changeWorkState: (id, estado, motivo) => mutar(trabajosApi.cambiarEstado(id, { estado, motivo })),
    addMember: (trabajoId, usuarioId) => mutar(trabajosApi.agregarIntegrante(trabajoId, { usuarioId })),
    removeMember: (trabajoId, usuarioId) => mutar(trabajosApi.retirarIntegrante(trabajoId, usuarioId)),
    setResponsable: (trabajoId, usuarioId) => mutar(trabajosApi.cambiarResponsable(trabajoId, { usuarioId })),
    searchStudents,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
