import { CRITERIOS, HORAS, SALAS, VENTANA_SUST } from '../data/seed.js';
import { HOY } from './dates.js';
import * as D from './domain.js';
import { apiRequest } from '../context/AppContext.jsx';

export function createSeguimientoActions({ db, reloadDb, ok, fail }) {
  const requestAdvisor = async (tid, aid, mensaje) => {
    const t = D.byId(db.trabajos, tid);
    const a = D.byId(db.usuarios, aid);
    if (t.asesorId) return fail('Tu trabajo ya tiene asesor asignado.');
    const act = D.solicitudActiva(db, tid);
    if (act) return fail('activa', { solicitud: act });
    if (D.cupoAsesor(db, a).disponible <= 0) return fail('sincupo');
    if (!a.lineas.includes(t.linea)) return fail(`${D.nombreAsesor(a)} solo recibe solicitudes de sus líneas declaradas.`);

    const res = await apiRequest('/solicitudes', 'POST', { trabajoId: tid, asesorId: aid, mensaje });
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const withdrawRequest = async (id) => {
    const res = await apiRequest(`/solicitudes/${id}/retirar`, 'PATCH');
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const resolveRequest = async (id, aceptar, motivo = '') => {
    const res = await apiRequest(`/solicitudes/${id}/resolver`, 'PATCH', { aceptar, motivo });
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok({ trabajoId: res.data?.trabajoId });
  };

  const endAdvisory = async (tid, motivo) => {
    const res = await apiRequest(`/trabajos/${tid}/terminar-asesoria`, 'PATCH', { motivo });
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const updateAdvisorProfile = async (id, p) => {
    const res = await apiRequest(`/usuarios/${id}`, 'PUT', p);
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const addEntregable = async (tid, f) => {
    const res = await apiRequest(`/trabajos/${tid}/entregables`, 'POST', f);
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const updateEntregable = async (id, f) => {
    const res = await apiRequest(`/entregables/${id}`, 'PUT', f);
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const deleteEntregable = async (id) => {
    const res = await apiRequest(`/entregables/${id}`, 'DELETE');
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const applyTemplate = async (tid) => {
    const res = await apiRequest(`/trabajos/${tid}/plantilla`, 'POST');
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const addAvance = async (eid, f) => {
    const res = await apiRequest(`/entregables/${eid}/avances`, 'POST', f);
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const reviewAvance = async (avId, decision, comentario, autorId) => {
    const res = await apiRequest(`/avances/${avId}/revisar`, 'PATCH', { decision, comentario, autorId });
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const addComment = async (avId, texto, u) => {
    const res = await apiRequest(`/avances/${avId}/comentarios`, 'POST', {
      autorId: u.id,
      rol: u.rol,
      texto,
    });
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const alternativas = (fecha, sala, excluir) => {
    const libres = [];
    [sala, ...SALAS.filter((s) => s !== sala)].forEach((s) => {
      HORAS.forEach((h) => {
        if (!D.slotOcupado(db, fecha, h, s, excluir) && libres.length < 2) libres.push({ sala: s, hora: h, fecha });
      });
    });
    return libres;
  };

  const checkSlot = (f, excluir) => {
    if (f.fecha < VENTANA_SUST.ini || f.fecha > VENTANA_SUST.fin) {
      return fail('La fecha debe estar dentro de la ventana de sustentaciones (07/12/2026 – 19/12/2026).');
    }
    const c = D.slotOcupado(db, f.fecha, f.hora, f.sala, excluir);
    if (c) return fail('ocupada', { conflicto: c, alternativas: alternativas(f.fecha, f.sala, excluir) });
    return null;
  };

  const programSust = async (f) => {
    const err = checkSlot(f);
    if (err) return err;
    const res = await apiRequest('/sustentaciones', 'POST', f);
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok({ sust: res.data.sust });
  };

  const rescheduleSust = async (id, f) => {
    const err = checkSlot(f, id);
    if (err) return err;
    const res = await apiRequest(`/sustentaciones/${id}`, 'PUT', f);
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const setJury = async (id, jurado, presidenteId) => {
    const res = await apiRequest(`/sustentaciones/${id}/jurado`, 'PUT', { jurado, presidenteId });
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const registerActa = async (id, { notas, resultado, observaciones }, borrador) => {
    const s = D.byId(db.sustentaciones, id);
    const acta = { notas, final: D.notaFinal(notas, CRITERIOS), resultado, observaciones, fecha: HOY, borrador: !!borrador };
    if (!borrador) {
      if (s.jurado.length !== 3) return fail('Conforma el jurado antes de registrar el acta.');
      if (CRITERIOS.some((c) => notas[c.id] === '' || notas[c.id] === undefined || Number(notas[c.id]) < 0 || Number(notas[c.id]) > 20)) {
        return fail('Ingresa una nota de 0 a 20 en cada criterio.');
      }
    }
    const res = await apiRequest(`/sustentaciones/${id}/acta`, 'POST', { acta, borrador: !!borrador });
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  return {
    requestAdvisor,
    withdrawRequest,
    resolveRequest,
    endAdvisory,
    updateAdvisorProfile,
    addEntregable,
    updateEntregable,
    deleteEntregable,
    applyTemplate,
    addAvance,
    reviewAvance,
    addComment,
    programSust,
    rescheduleSust,
    setJury,
    registerActa,
    alternativas,
  };
}