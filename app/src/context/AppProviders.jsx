// Composición de todos los Context y el hook `useApp`, que los reúne para los componentes que necesitan varios a la vez.
// Orden de anidación: Notificaciones → Auth → Datos → (Cuenta, Trabajos, Asesoría, Entregables, Sustentaciones, Admin).
import { NotificationProvider, useNotificaciones } from './NotificationContext.jsx';
import { AuthProvider, useAuth } from './AuthContext.jsx';
import { DataProvider, useData } from './DataContext.jsx';
import { CuentaProvider, useCuenta } from './CuentaContext.jsx';
import { TrabajosProvider, useTrabajos } from './TrabajosContext.jsx';
import { AsesoriaProvider, useAsesoria } from './AsesoriaContext.jsx';
import { EntregablesProvider, useEntregables } from './EntregablesContext.jsx';
import { SustentacionesProvider, useSustentaciones } from './SustentacionesContext.jsx';
import { AdminProvider, useAdmin } from './AdminContext.jsx';

export function AppProvider({ children }) {
  return (
    <NotificationProvider>
      <AuthProvider>
        <DataProvider>
          <CuentaProvider>
            <TrabajosProvider>
              <AsesoriaProvider>
                <EntregablesProvider>
                  <SustentacionesProvider>
                    <AdminProvider>{children}</AdminProvider>
                  </SustentacionesProvider>
                </EntregablesProvider>
              </AsesoriaProvider>
            </TrabajosProvider>
          </CuentaProvider>
        </DataProvider>
      </AuthProvider>
    </NotificationProvider>
  );
}

export function useApp() {
  const auth = useAuth();
  const datos = useData();
  // Sin token no hay usuario (aunque la foto de datos anterior siga en memoria hasta recargar).
  const user = auth.token ? datos.me || auth.usuarioSesion : null;
  return {
    ...useNotificaciones(), ...auth, ...datos, ...useCuenta(), ...useTrabajos(), ...useAsesoria(),
    ...useEntregables(), ...useSustentaciones(), ...useAdmin(), user,
  };
}
