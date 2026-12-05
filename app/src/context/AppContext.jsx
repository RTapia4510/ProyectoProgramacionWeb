import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as D from '../services/domain.js';
import { createAuthActions } from '../services/authService.js';
import { createTrabajosActions } from '../services/trabajosService.js';
import { createSeguimientoActions } from '../services/seguimientoService.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const SES_KEY = 'tfc-session-v1';
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');

const EMPTY_DB = {
  usuarios: [],
  trabajos: [],
  solicitudes: [],
  entregables: [],
  avances: [],
  sustentaciones: [],
  borradores: {},
};

const fail = (error, extra = {}) => ({ ok: false, error, ...extra });
const ok = (extra = {}) => ({ ok: true, ...extra });

export async function apiRequest(ruta, metodo = 'GET', datos) {
  try {
    const res = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      ...(datos !== undefined ? { body: JSON.stringify(datos) } : {}),
    });
    const json = await res.json();
    if (!res.ok) {
      return { ok: false, error: json.error || 'Error en la operación', ...json };
    }
    return { ok: true, data: json };
  } catch {
    return { ok: false, error: 'No se pudo conectar con el servidor' };
  }
}

export function AppProvider({ children }) {
  const [db, setDb] = useState(EMPTY_DB);
  const [cargando, setCargando] = useState(true);
  const [sesionId, setSesionId] = useState(() => localStorage.getItem(SES_KEY));
  const [toasts, setToasts] = useState([]);

  const reloadDb = useCallback(async () => {
    setCargando(true);
    const res = await apiRequest('/bootstrap');
    if (res.ok && res.data) {
      setDb(res.data);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    reloadDb();
  }, [reloadDb]);

  const user = useMemo(
    () => db.usuarios.find((u) => String(u.id) === String(sesionId) && u.estado === 'activo') || null,
    [db, sesionId]
  );

  const notify = useCallback((type, title, text) => {
    const id = D.uid('n');
    setToasts((t) => [...t, { id, type, title, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5500);
  }, []);

  const dismiss = (id) => setToasts((t) => t.filter((x) => x.id !== id));
  const patch = (k, id, p) =>
    setDb((d) => ({
      ...d,
      [k]: d[k].map((x) => (String(x.id) === String(id) ? { ...x, ...(typeof p === 'function' ? p(x) : p) } : x)),
    }));
  const push = (k, item) => setDb((d) => ({ ...d, [k]: [...d[k], item] }));
  const drop = (k, id) => setDb((d) => ({ ...d, [k]: d[k].filter((x) => String(x.id) !== String(id)) }));

  const logout = () => {
    localStorage.removeItem(SES_KEY);
    setSesionId(null);
  };

  const resetDemo = async () => {
    logout();
    await reloadDb();
  };

  const helpers = { db, setDb, reloadDb, sesionId, setSesionId, SES_KEY, patch, push, drop, ok, fail, logout };

  const value = {
    db,
    cargando,
    reloadDb,
    user,
    toasts,
    notify,
    dismiss,
    resetDemo,
    logout,
    ...createAuthActions(helpers),
    ...createTrabajosActions(helpers),
    ...createSeguimientoActions(helpers),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}