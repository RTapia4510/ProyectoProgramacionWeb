import { HOY } from './dates.js';
import * as D from './domain.js';
import * as trabajosApi from './trabajos.api.js';

export const normalizarTrabajoApi = (t) => ({
  ...t,
  integrantes: Array.isArray(t.integrantes)
    ? t.integrantes.map((m) => (typeof m === 'object' && m !== null ? m.id : m))
    : [],
  asesorId: t.asesorId ?? null,
  motivoEstado: t.motivoEstado ?? '',
  cerradoEn: t.cerradoEn ?? null,
});

export function createTrabajosActions({ db, setDb, patch, ok, fail }) {
  const createWork = async (f, estId) => {
    const vig = D.trabajosDe(db, estId).find(D.esVigente);
    if (vig) return fail('Ya tienes un trabajo vigente.', { vigente: vig });
    const est = D.byId(db.usuarios, estId);

    const res = await trabajosApi.crearTrabajo({
      ...f,
      carrera: est.carrera,
      responsableId: estId,
      integrantesIds: [estId],
    });

    if (res.ok) {
      const trabajo = normalizarTrabajoApi(res.data);
      setDb((d) => {
        const b = { ...d.borradores };
        delete b[estId];
        return { ...d, trabajos: [...d.trabajos, trabajo], borradores: b };
      });
      return ok({ trabajo });
    }

    if (res.error !== 'No se pudo conectar con el servidor') {
      return fail(res.error);
    }

    const n = String(Math.max(0, ...db.trabajos.map((t) => parseInt(t.codigo.split('-').pop(), 10) || 0)) + 1).padStart(3, '0');
    const trabajo = {
      id: `t${n}`, codigo: `TFC-2026-2-${n}`, carrera: est.carrera, estado: 'propuesta',
      responsableId: estId, integrantes: [estId], asesorId: null, registrado: HOY, motivoEstado: '', cerradoEn: null, ...f,
    };
    setDb((d) => {
      const b = { ...d.borradores };
      delete b[estId];
      return { ...d, trabajos: [...d.trabajos, trabajo], borradores: b };
    });
    return ok({ trabajo });
  };

  const saveDraft = async (estId, f) => {
    setDb((d) => ({ ...d, borradores: { ...d.borradores, [estId]: f } }));
    await trabajosApi.guardarBorrador(estId, f);
  };

  const updateWork = async (id, p) => {
    const actual = D.byId(db.trabajos, id);
    const res = await trabajosApi.actualizarTrabajo(id, { ...actual, ...p });
    if (!res.ok && res.error !== 'No se pudo conectar con el servidor') {
      return fail(res.error);
    }
    patch('trabajos', id, res.ok ? normalizarTrabajoApi(res.data) : p);
    return ok();
  };

  const changeWorkState = async (id, nuevo, motivo) => {
    if (nuevo === 'concluido') {
      const es = D.entregablesDe(db, id).filter((e) => e.obligatorio);
      const pend = es.filter((e) => !D.aprobadoE(db, e)).length;
      if (!es.length) return fail('El trabajo aún no tiene plan de entregables.');
      if (pend) return fail(pend === 1 ? 'Queda 1 entregable sin aprobar.' : `Quedan ${pend} entregables sin aprobar.`);
    }

    const res = await trabajosApi.cambiarEstadoTrabajo(id, nuevo, motivo);
    if (!res.ok && res.error !== 'No se pudo conectar con el servidor') {
      return fail(res.error);
    }

    setDb((d) => ({
      ...d,
      trabajos: d.trabajos.map((t) => (t.id === id ? { ...t, estado: nuevo, motivoEstado: motivo, cerradoEn: HOY } : t)),
      solicitudes: nuevo === 'desistido'
        ? d.solicitudes.map((s) => (s.trabajoId === id && s.estado === 'pendiente' ? { ...s, estado: 'retirada', fechaResolucion: HOY } : s))
        : d.solicitudes,
    }));
    return ok();
  };

  const addMember = async (tid, sid) => {
    const t = D.byId(db.trabajos, tid);
    if (t.integrantes.length >= 3) return fail('El equipo ya tiene 3 integrantes.');
    const otro = db.trabajos.find((x) => x.id !== tid && D.esVigente(x) && x.integrantes.includes(sid));
    if (otro) return fail('conflicto', { conflicto: otro });

    const res = await trabajosApi.agregarIntegrante(tid, sid);
    if (!res.ok && res.error !== 'No se pudo conectar con el servidor') {
      return fail(res.error);
    }

    patch('trabajos', tid, { integrantes: [...t.integrantes, sid] });
    return ok();
  };

  const removeMember = async (tid, sid) => {
    const res = await trabajosApi.retirarIntegrante(tid, sid);
    if (!res.ok && res.error !== 'No se pudo conectar con el servidor') {
      return fail(res.error);
    }
    patch('trabajos', tid, (t) => ({ integrantes: t.integrantes.filter((x) => x !== sid) }));
    return ok();
  };

  const setResponsable = async (tid, sid) => {
    const res = await trabajosApi.cambiarResponsable(tid, sid);
    if (!res.ok && res.error !== 'No se pudo conectar con el servidor') {
      return fail(res.error);
    }
    patch('trabajos', tid, { responsableId: sid });
    return ok();
  };

  return { createWork, saveDraft, updateWork, changeWorkState, addMember, removeMember, setResponsable };
}