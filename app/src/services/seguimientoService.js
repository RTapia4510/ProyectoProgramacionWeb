import { CRITERIOS, FECHAS_PLANTILLA, HORAS, SALAS, SEMESTRE, VENTANA_SUST } from '../data/seed.js';
import { HOY } from './dates.js';
import * as D from './domain.js';

export function createSeguimientoActions({ db, setDb, patch, push, drop, ok, fail }) {
  const requestAdvisor = (tid, aid, mensaje) => {
    const t = D.byId(db.trabajos, tid);
    const a = D.byId(db.usuarios, aid);
    if (t.asesorId) return fail('Tu trabajo ya tiene asesor asignado.');
    const act = D.solicitudActiva(db, tid);
    if (act) return fail('activa', { solicitud: act });
    if (D.cupoAsesor(db, a).disponible <= 0) return fail('sincupo');
    if (!a.lineas.includes(t.linea)) return fail(`${D.nombreAsesor(a)} solo recibe solicitudes de sus líneas declaradas.`);
    push('solicitudes', { id: D.uid('s'), trabajoId: tid, asesorId: aid, mensaje, estado: 'pendiente', fecha: HOY, fechaResolucion: null, motivo: '' });
    return ok();
  };

  const withdrawRequest = (id) => patch('solicitudes', id, { estado: 'retirada', fechaResolucion: HOY });

  const resolveRequest = (id, aceptar, motivo = '') => {
    const s = D.byId(db.solicitudes, id);
    if (!aceptar) {
      patch('solicitudes', id, { estado: 'rechazada', fechaResolucion: HOY, motivo });
      return ok();
    }
    const a = D.byId(db.usuarios, s.asesorId);
    if (D.cupoAsesor(db, a).disponible <= 0) {
      return fail('Ya no tienes cupo disponible. Termina una asesoría vigente o pide ampliar tu cupo máximo.');
    }
    setDb((d) => ({
      ...d,
      solicitudes: d.solicitudes.map((x) => (x.id === id ? { ...x, estado: 'aceptada', fechaResolucion: HOY } : x.trabajoId === s.trabajoId && x.estado === 'pendiente' ? { ...x, estado: 'retirada', fechaResolucion: HOY } : x)),
      trabajos: d.trabajos.map((t) => (t.id === s.trabajoId ? { ...t, asesorId: s.asesorId, estado: 'en_desarrollo' } : t)),
    }));
    return ok({ trabajoId: s.trabajoId });
  };

  const endAdvisory = (tid, motivo) => patch('trabajos', tid, (t) => ({
    asesorId: null,
    historialAsesoria: [...(t.historialAsesoria || []), { asesorId: t.asesorId, motivo, fecha: HOY }],
  }));

  const updateAdvisorProfile = (id, p) => patch('usuarios', id, p);

  const checkItem = (tid, f, excluirId) => {
    const suma = D.sumaPesos(db, tid, excluirId) + f.peso;
    if (suma > 100) return fail(`Con este peso el plan suma ${suma}`, { suma });
    if (f.fechaLimite < SEMESTRE.ini || f.fechaLimite > SEMESTRE.fin) return fail('La fecha límite debe caer dentro del semestre 2026-2.');
    return null;
  };

  const addEntregable = (tid, f) => {
    const err = checkItem(tid, f);
    if (err) return err;
    const orden = Math.max(0, ...D.entregablesDe(db, tid).map((e) => e.orden)) + 1;
    push('entregables', { id: D.uid('en'), trabajoId: tid, orden, ...f });
    return ok();
  };

  const updateEntregable = (id, f) => {
    const e = D.byId(db.entregables, id);
    const err = checkItem(e.trabajoId, f, id);
    if (err) return err;
    patch('entregables', id, f);
    return ok();
  };

  const deleteEntregable = (id) => {
    if (D.avancesDe(db, id).length) return fail('No se puede eliminar un entregable con avances registrados.');
    drop('entregables', id);
    return ok();
  };

  const applyTemplate = (tid) => {
    if (D.entregablesDe(db, tid).length) return fail('La plantilla solo se carga cuando el plan está vacío.');
    setDb((d) => ({ ...d, entregables: [...d.entregables, ...D.planPlantilla(tid, FECHAS_PLANTILLA)] }));
    return ok();
  };

  const addAvance = (eid, f) => {
    const e = D.byId(db.entregables, eid);
    const info = D.infoEntregable(db, e, D.entregablesDe(db, e.trabajoId));
    if (!info.puedeRegistrar) return fail('Este entregable no admite nuevos avances en este momento.');
    push('avances', {
      id: D.uid('v'), entregableId: eid, version: info.versiones + 1, enlace: f.enlace,
      descripcion: f.descripcion, fechaEntrega: HOY, estado: 'entregado', retraso: HOY > e.fechaLimite,
      fechaRevision: null, comentarios: [],
    });
    return ok();
  };

  const reviewAvance = (avId, decision, comentario, autorId) => {
    if (decision === 'observado' && comentario.trim().length < 30) {
      return fail('Para observar un avance debes indicar qué corregir (mínimo 30 caracteres).');
    }
    patch('avances', avId, (a) => ({
      estado: decision,
      fechaRevision: HOY,
      comentarios: comentario.trim()
        ? [...a.comentarios, { id: D.uid('c'), autorId, rol: 'asesor', texto: comentario.trim(), fecha: HOY }]
        : a.comentarios,
    }));
    return ok();
  };

  const addComment = (avId, texto, u) => patch('avances', avId, (a) => ({
    comentarios: [...a.comentarios, { id: D.uid('c'), autorId: u.id, rol: u.rol, texto: texto.trim(), fecha: HOY }],
  }));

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

  const programSust = (f) => {
    const t = D.byId(db.trabajos, f.trabajoId);
    if (!t || t.estado !== 'concluido') return fail('Solo los trabajos en estado Concluido pueden programarse.');
    if (D.sustDe(db, t.id)) return fail('Este trabajo ya tiene una sustentación.');
    const err = checkSlot(f);
    if (err) return err;
    const s = { id: D.uid('su'), ...f, jurado: [], presidenteId: null, estado: 'programada', programadaEl: HOY, acta: null };
    push('sustentaciones', s);
    return ok({ sust: s });
  };

  const rescheduleSust = (id, f) => {
    const err = checkSlot(f, id);
    if (err) return err;
    patch('sustentaciones', id, { ...f, estado: 'reprogramada' });
    return ok();
  };

  const setJury = (id, jurado, presidenteId) => {
    const s = D.byId(db.sustentaciones, id);
    const t = D.byId(db.trabajos, s.trabajoId);
    const ms = jurado.map((j) => D.byId(db.usuarios, j));
    if (jurado.length !== 3) return fail('El jurado se compone de 3 miembros.');
    if (jurado.includes(t.asesorId)) return fail('El asesor del trabajo no puede integrar el jurado.');
    if (!presidenteId || !jurado.includes(presidenteId)) return fail('Designa al presidente del jurado.');
    if (!ms.some((m) => m.grado === 'Doctor')) return fail('Al menos un miembro debe tener grado de doctor.');
    if (!ms.some((m) => m.departamento === t.carrera)) return fail('Al menos un miembro debe pertenecer al departamento del trabajo.');
    patch('sustentaciones', id, { jurado, presidenteId });
    return ok();
  };

  const registerActa = (id, { notas, resultado, observaciones }, borrador) => {
    const s = D.byId(db.sustentaciones, id);
    const acta = { notas, final: D.notaFinal(notas, CRITERIOS), resultado, observaciones, fecha: HOY, borrador: !!borrador };
    if (borrador) {
      patch('sustentaciones', id, { actaBorrador: acta });
      return ok();
    }
    if (s.jurado.length !== 3) return fail('Conforma el jurado antes de registrar el acta.');
    if (CRITERIOS.some((c) => notas[c.id] === '' || notas[c.id] === undefined || Number(notas[c.id]) < 0 || Number(notas[c.id]) > 20)) {
      return fail('Ingresa una nota de 0 a 20 en cada criterio.');
    }
    patch('sustentaciones', id, { acta, actaBorrador: null, estado: resultado === 'Desaprobado' ? 'desaprobada' : 'realizada' });
    return ok();
  };

  return {
    requestAdvisor, withdrawRequest, resolveRequest, endAdvisory, updateAdvisorProfile,
    addEntregable, updateEntregable, deleteEntregable, applyTemplate, addAvance,
    reviewAvance, addComment, programSust, rescheduleSust, setJury, registerActa, alternativas,
  };
}