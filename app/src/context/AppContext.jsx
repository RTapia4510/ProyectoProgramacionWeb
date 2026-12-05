import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeed } from '../data/seed.js';
import * as D from '../services/domain.js';
import * as trabajosApi from '../services/trabajos.api.js';
import { createAuthActions } from '../services/authService.js';
import { createTrabajosActions, normalizarTrabajoApi } from '../services/trabajosService.js';
import { createSeguimientoActions } from '../services/seguimientoService.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const DB_KEY = 'tfc-db-v1';
const SES_KEY = 'tfc-session-v1';

const loadDb = () => {
  try {
    const raw = localStorage.getItem(DB_KEY);
    return raw ? JSON.parse(raw) : createSeed();
  } catch {
    return createSeed();
  }
};

const fail = (error, extra = {}) => ({ ok: false, error, ...extra });
const ok = (extra = {}) => ({ ok: true, ...extra });

export function AppProvider({ children }) {
  const [db, setDb] = useState(loadDb);
  const [sesionId, setSesionId] = useState(() => localStorage.getItem(SES_KEY));
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch { /* sin almacenamiento */ }
  }, [db]);

  const user = useMemo(
    () => db.usuarios.find((u) => String(u.id) === String(sesionId) && u.estado === 'activo') || null,
    [db, sesionId]
  );

  // Sincroniza trabajos y borrador de HU-2 desde PostgreSQL cuando hay un estudiante autenticado
  useEffect(() => {
    if (!user || user.rol !== 'estudiante' || !Number.isInteger(Number(user.id))) return;
    let activo = true;

    (async () => {
      const [resTrabajos, resBorrador] = await Promise.all([
        trabajosApi.listarTrabajos(user.id),
        trabajosApi.obtenerBorrador(user.id),
      ]);
      if (!activo) return;

      setDb((d) => {
        let trabajos = d.trabajos;
        if (resTrabajos.ok && Array.isArray(resTrabajos.data)) {
          const remotos = resTrabajos.data.map(normalizarTrabajoApi);
          const idsRemotos = new Set(remotos.map((x) => String(x.id)));
          const otros = d.trabajos.filter((x) => !idsRemotos.has(String(x.id)) && !x.integrantes.includes(user.id));
          trabajos = [...otros, ...remotos];
        }

        const borradores = { ...d.borradores };
        if (resBorrador.ok) {
          if (resBorrador.data?.datos) borradores[user.id] = resBorrador.data.datos;
          else delete borradores[user.id];
        }

        return { ...d, trabajos, borradores };
      });
    })();

    return () => { activo = false; };
  }, [user]);

  const notify = useCallback((type, title, text) => {
    const id = D.uid('n');
    setToasts((t) => [...t, { id, type, title, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5500);
  }, []);

  const dismiss = (id) => setToasts((t) => t.filter((x) => x.id !== id));
  const patch = (k, id, p) => setDb((d) => ({ ...d, [k]: d[k].map((x) => (x.id === id ? { ...x, ...(typeof p === 'function' ? p(x) : p) } : x)) }));
  const push = (k, item) => setDb((d) => ({ ...d, [k]: [...d[k], item] }));
  const drop = (k, id) => setDb((d) => ({ ...d, [k]: d[k].filter((x) => x.id !== id) }));
  const logout = () => { localStorage.removeItem(SES_KEY); setSesionId(null); };
  const resetDemo = () => { setDb(createSeed()); logout(); };

  const helpers = { db, setDb, sesionId, setSesionId, SES_KEY, patch, push, drop, ok, fail, logout };

  const value = {
    db, user, toasts, notify, dismiss, resetDemo,
    ...createAuthActions(helpers),
    ...createTrabajosActions(helpers),
    ...createSeguimientoActions(helpers),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}