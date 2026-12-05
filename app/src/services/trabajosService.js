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

export function createTrabajosActions({ db, setDb, reloadDb, ok, fail }) {
  const createWork = async (f, estId) => {
    const vig = D.trabajosDe(db, estId).find(D.esVigente);
    if (vig) return fail('Ya tienes un trabajo vigente.', { vigente: vig });
    const est = D.byId(db.usuarios, estId);

    const res = await trabajosApi.crearTrabajo({
      ...f,
      carrera: est?.carrera,
      responsableId: estId,
      integrantesIds: [estId],
    });

    if (!res.ok) {
      return fail(res.error);
    }

    await reloadDb();
    return ok({ trabajo: normalizarTrabajoApi(res.data) });
  };

  const saveDraft = async (estId, f) => {
    setDb((d) => ({ ...d, borradores: { ...d.borradores, [estId]: f } }));
    const res = await trabajosApi.guardarBorrador(estId, f);
    if (!res.ok) {
      return fail(res.error);
    }
    return ok();
  };

  const updateWork = async (id, p) => {
    const actual = D.byId(db.trabajos, id);
    const res = await trabajosApi.actualizarTrabajo(id, { ...actual, ...p });
    if (!res.ok) {
      return fail(res.error);
    }
    await reloadDb();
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
    if (!res.ok) {
      return fail(res.error);
    }

    await reloadDb();
    return ok();
  };

  const addMember = async (tid, sid) => {
    const t = D.byId(db.trabajos, tid);
    if (t.integrantes.length >= 3) return fail('El equipo ya tiene 3 integrantes.');
    const otro = db.trabajos.find((x) => x.id !== tid && D.esVigente(x) && x.integrantes.includes(sid));
    if (otro) return fail('conflicto', { conflicto: otro });

    const res = await trabajosApi.agregarIntegrante(tid, sid);
    if (!res.ok) {
      return fail(res.error);
    }

    await reloadDb();
    return ok();
  };

  const removeMember = async (tid, sid) => {
    const res = await trabajosApi.retirarIntegrante(tid, sid);
    if (!res.ok) {
      return fail(res.error);
    }
    await reloadDb();
    return ok();
  };

  const setResponsable = async (tid, sid) => {
    const res = await trabajosApi.cambiarResponsable(tid, sid);
    if (!res.ok) {
      return fail(res.error);
    }
    await reloadDb();
    return ok();
  };

  return { createWork, saveDraft, updateWork, changeWorkState, addMember, removeMember, setResponsable };
}