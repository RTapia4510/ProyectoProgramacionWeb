// Notificaciones de resultado (toasts) disponibles para toda la aplicación.
import { createContext, useCallback, useContext, useState } from 'react';
import { uid } from '../services/domain.jsx';

const Ctx = createContext(null);
export const useNotificaciones = () => useContext(Ctx);

export function NotificationProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const notify = useCallback((type, title, text) => {
    const id = uid('n');
    setToasts((t) => [...t, { id, type, title, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5500);
  }, []);
  return <Ctx.Provider value={{ toasts, notify, dismiss }}>{children}</Ctx.Provider>;
}
