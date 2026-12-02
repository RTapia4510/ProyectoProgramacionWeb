// Administración (coordinación): bloqueo de usuarios, validación de asesores, cupos e invitaciones.
import { createContext, useContext } from 'react';
import { adminApi } from '../api/servicios.jsx';
import { useData } from './DataContext.jsx';

const Ctx = createContext(null);
export const useAdmin = () => useContext(Ctx);

export function AdminProvider({ children }) {
  const { mutar } = useData();
  const value = {
    blockUser: (id, motivo) => mutar(adminApi.bloquear(id, { motivo })),
    unblockUser: (id) => mutar(adminApi.desbloquear(id)),
    validateAdvisor: (id, cupoMax) => mutar(adminApi.validarAsesor(id, { cupoMax })),
    rejectAdvisor: (id) => mutar(adminApi.rechazarAsesor(id)),
    setCupoMax: (id, cupoMax) => mutar(adminApi.actualizarCupo(id, { cupoMax })),
    inviteCoordinator: (datos) => mutar(adminApi.invitar(datos)),
    cancelInvitation: (id) => mutar(adminApi.cancelarInvitacion(id)),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
