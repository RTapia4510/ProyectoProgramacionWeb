// HU-2 · Ficha del trabajo (propuesta sin asesor, en desarrollo con asesor, concluido en modo lectura).
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppProviders.jsx';
import * as D from '../../services/domain.jsx';
import { fmt } from '../../services/dates.jsx';
import { Avatar, ConfirmModal, EmptyState, Field, LineTags, Modal, Progress, Tag, inv } from '../../components/ui.jsx';

export default function MyWork() {
  const { db, user, changeWorkState, withdrawRequest, notify } = useApp();
  const nav = useNavigate();
  const [modal, setModal] = useState(false);
  const [estado, setEstado] = useState('');
  const [motivo, setMotivo] = useState('');
  const [err, setErr] = useState('');
  const [ret, setRet] = useState(false);
  const t = D.trabajoActivo(db, user.id);
  if (!t) return <div className="card-tfc"><EmptyState title="Aún no registras tu trabajo" text="Registra tu propuesta para formar tu equipo, solicitar asesor y recibir tu plan de entregables." action={<Link to="/mi-trabajo/nuevo" className="btn btn-primary">Registrar mi trabajo</Link>} /></div>;

  const pct = D.avanceTrabajo(db, t.id);
  const es = D.entregablesDe(db, t.id);
  const al = D.alertasTrabajo(db, t.id);
  const asesor = D.byId(db.usuarios, t.asesorId);
  const vigente = D.esVigente(t);
  const resp = t.responsableId === user.id;
  const sol = D.solicitudActiva(db, t.id);
  const sust = D.sustDe(db, t.id);
  const solicitudes = db.solicitudes.filter((x) => x.trabajoId === t.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const rechazada = !asesor && !sol && solicitudes[0] && solicitudes[0].estado === 'rechazada' ? solicitudes[0] : null;
  const etapa = D.etapaActual();
  const sugeridos = db.usuarios.filter((u) => u.rol === 'asesor' && u.estado === 'activo' && u.lineas.includes(t.linea)).map((a) => ({ a, c: D.cupoAsesor(db, a) })).filter((x) => x.c.disponible > 0).slice(0, 3);
  const opciones = t.estado === 'propuesta' ? ['desistido'] : ['concluido', 'desistido'];
  const minMotivo = estado === 'desistido' ? 40 : 10;

  const confirmar = async () => {
    if (!estado) return setErr('Selecciona el nuevo estado');
    if (motivo.trim().length < minMotivo) return setErr(`Motivo obligatorio: mínimo ${minMotivo} caracteres · ${motivo.trim().length} / 500`);
    const r = await changeWorkState(t.id, estado, motivo.trim());
    if (!r.ok) { setModal(false); return notify('danger', 'No se pudo actualizar el estado', r.error); }
    setModal(false); setEstado(''); setMotivo('');
    notify('success', `Estado actualizado a ${D.TAGS[estado][0]}`, 'Se notificó al asesor y a la coordinación.');
  };

  return (
    <>
      <div className="card-tfc pad mb-3">
        <div className="d-flex flex-wrap justify-content-between gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 mb-2"><Tag k={t.estado} /><span className="aux">{t.cerradoEn && !vigente ? `Cerrado el ${fmt(t.cerradoEn)}` : `Registrado el ${fmt(t.registrado)}`} · código {t.codigo}</span></div>
            <h1 className="mb-1">{t.titulo}</h1>
            <div className="text-muted2">{t.linea} · {t.carrera}{asesor && !vigente ? ` · asesor ${D.nombreAsesor(asesor)}` : ''}</div>
          </div>
          <div className="d-flex gap-2 align-items-start flex-wrap">
            {sust && <Link to="/mi-sustentacion" className="btn btn-primary">Ver mi sustentación</Link>}
            <Link to="/mi-trabajo/consolidado" className="btn btn-outline-primary">Vista consolidada</Link>
            <Link to="/mis-trabajos" className="btn btn-outline-primary">Mis trabajos</Link>
            <button className="btn btn-outline-primary" disabled={!vigente || !resp} onClick={() => nav('/mi-trabajo/editar')}>Editar ficha</button>
            {vigente && <button className="btn btn-outline-danger" disabled={!resp} onClick={() => { setErr(''); setModal(true); }}>Cambiar estado</button>}
          </div>
        </div>
        <div className="d-flex align-items-center gap-3 border-top mt-3 pt-3">
          <span className="eyebrow">Avance</span><Progress value={pct} className="flex-grow-1" tone={pct === 100 ? 'ok' : ''} /><span className="pct">{pct}%</span>
          <span className="aux">{es.length ? `${es.filter((e) => D.aprobadoE(db, e)).length} de ${es.length} entregables aprobados${D.proximoVencimiento(db, t.id) ? ` · próximo vencimiento ${fmt(D.proximoVencimiento(db, t.id))}` : ''}` : 'El plan de entregables se habilita cuando un asesor acepte'}</span>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-8 d-grid gap-3 align-content-start">
          {rechazada && vigente && (
            <div className="card-tfc danger pad"><div className="fw-bold text-danger2 mb-1">Tu solicitud fue rechazada</div>
              <div className="small text-danger2">{D.nombreAsesor(D.byId(db.usuarios, rechazada.asesorId))} rechazó tu solicitud el {fmt(rechazada.fechaResolucion)}. Motivo: «{rechazada.motivo || 'no indicado'}». Puedes solicitar a otro asesor.</div></div>
          )}
          {!asesor && vigente && (
            <div className="card-tfc dashed pad text-center">
              <div className="empty ok py-3"><div className="icon">＋</div>
                <h2 className="mb-2">{sol ? 'Solicitud de asesoría pendiente' : 'Aún no tienes asesor'}</h2>
                {sol ? (
                  <><p className="text-muted2">Enviaste una solicitud a {D.nombreAsesor(D.byId(db.usuarios, sol.asesorId))} el {fmt(sol.fecha)}. Te avisaremos cuando responda.</p>
                    <button className="btn btn-outline-danger" disabled={!resp} onClick={() => setRet(true)}>Retirar solicitud</button></>
                ) : (
                  <><p className="text-muted2 mx-auto" style={{ maxWidth: 460 }}>Elige un asesor del directorio entre quienes tengan cupo en {t.linea}. Solo puedes mantener una solicitud activa por trabajo.</p>
                    <Link to="/asesores" className="btn btn-primary">Buscar asesor con cupo</Link></>
                )}
              </div>
            </div>
          )}
          <div className="card-tfc pad"><h2 className="mb-2">Resumen</h2><p>{t.resumen}</p>{t.objetivos && <><div className="eyebrow mb-1">Objetivos</div><p className="small">{t.objetivos}</p></>}<LineTags items={t.palabras} /></div>
          {!vigente && es.length > 0 && (
            <div className="card-tfc pad"><h2 className="mb-3">Plan de entregables · modo lectura</h2>
              <div className="row g-2">{es.map((e) => <div className="col" key={e.id}><div style={{ borderTop: '3px solid var(--c-success)' }} className="pt-2"><Tag k={D.infoEntregable(db, e, es).estado} /><div className="small fw-semibold mt-1">{e.orden}. {e.nombre}</div><div className="aux">{e.peso} · {fmt(e.fechaLimite)}</div></div></div>)}</div>
              <div className="aux mt-3">Ya no se admiten nuevos avances. El historial de versiones y los comentarios siguen disponibles.</div></div>
          )}
          {solicitudes.length > 0 && (
            <div className="card-tfc pad"><h2 className="mb-3">Mis solicitudes de asesoría</h2>
              {solicitudes.map((x) => (
                <div className="rowline d-flex justify-content-between gap-3" key={x.id}>
                  <div><Link to={`/asesores/${x.asesorId}`} className="fw-semibold">{D.nombreAsesor(D.byId(db.usuarios, x.asesorId))}</Link><div className="aux">Enviada el {fmt(x.fecha)}{x.fechaResolucion ? ` · resuelta el ${fmt(x.fechaResolucion)}` : ''}</div>{x.motivo && <div className="small text-muted2">Motivo: {x.motivo}</div>}</div>
                  <Tag k={x.estado} />
                </div>))}
            </div>
          )}
          <div className="card-tfc pad">
            <div className="d-flex justify-content-between mb-3"><h2 className="mb-0">Equipo</h2>{vigente && <Link to="/mi-trabajo/equipo" className="fw-semibold">Gestionar equipo</Link>}</div>
            <div className="d-flex flex-wrap gap-2">{t.integrantes.map((i) => { const u = D.byId(db.usuarios, i); return <div className="card-tfc p-2 px-3 d-flex gap-2 align-items-center" key={i}><Avatar name={D.nombreCompleto(u)} size={28} /><span className="small">{D.nombreCompleto(u)} · {u.codigo}</span>{t.responsableId === i && <span className="tag st-warn">Responsable</span>}</div>; })}</div>
          </div>
        </div>
        <div className="col-lg-4 d-grid gap-3 align-content-start">
          {asesor && (
            <div className="card-tfc pad"><div className="eyebrow mb-2">Asesor asignado</div>
              <div className="d-flex gap-3 align-items-center mb-2"><Avatar name={D.nombreAsesor(asesor)} size={44} /><div><div className="fw-semibold">{D.nombreAsesor(asesor)}</div><div className="aux">{asesor.departamento}</div></div></div>
              <div className="aux mb-2">Responde en {asesor.tiempoRevision} días en promedio</div>
              <Link to={`/asesores/${asesor.id}`} className="btn btn-outline-primary w-100">Ver ficha del asesor</Link></div>
          )}
          {vigente && al.vencidos.length > 0 && (
            <div className="card-tfc warn pad"><div className="fw-bold text-warn2">Entregable vencido</div><div className="small text-warn2 my-2">{al.vencidos[0].e.nombre} · venció el {fmt(al.vencidos[0].e.fechaLimite)}</div><Link to="/entregables" className="btn btn-warn w-100">Registrar avance ahora</Link></div>
          )}
          {vigente && !asesor && etapa.n <= 2 && (
            <div className="card-tfc soft pad"><div className="fw-bold mb-1">Plazo de la etapa 2</div><div className="small">La asignación de asesores cierra el {fmt('2026-09-11')}. Faltan {D.diffDays('2026-09-11', D.HOY)} días.</div></div>
          )}
          {vigente && !asesor && sugeridos.length > 0 && (
            <div className="card-tfc pad"><div className="eyebrow mb-2">Asesores sugeridos</div>{sugeridos.map(({ a, c }) => <div className="small rowline" key={a.id}>{D.nombreAsesor(a)} · cupo {c.disponible} de {c.max}</div>)}</div>
          )}
          {vigente && (
            <div className="card-tfc pad"><div className="eyebrow mb-2">Accesos rápidos</div><div className="d-grid gap-2"><Link to="/entregables" className="btn btn-primary">Plan de entregables</Link><Link to="/retroalimentacion" className="btn btn-outline-primary">Retroalimentación</Link></div></div>
          )}
          {sust && !vigente && (
            <div className="card-tfc soft pad"><div className="eyebrow mb-1">Sustentación programada</div><div className="serif fs-4">{fmt(sust.fecha)} · {sust.hora}</div><div className="small mb-2">Sala {sust.sala} · modalidad {sust.modalidad.toLowerCase()}</div><Link to="/mi-sustentacion" className="btn btn-primary w-100">Ver detalle de mi sustentación</Link></div>
          )}
        </div>
      </div>

      {modal && (
        <Modal title="Cambiar estado del trabajo" onClose={() => setModal(false)} footer={<><button className="btn btn-link" onClick={() => setModal(false)}>Cancelar</button><button className={`btn ${estado === 'desistido' ? 'btn-danger' : 'btn-primary'}`} onClick={confirmar}>{estado === 'desistido' ? 'Desistir del trabajo' : estado === 'concluido' ? 'Marcar concluido' : 'Confirmar'}</button></>}>
          <div className="card-tfc flat p-2 mb-3 d-flex gap-2 align-items-center"><Tag k={t.estado} /> → {estado ? <Tag k={estado} /> : <span className="aux">elige un estado</span>}</div>
          <div className="mb-3">{opciones.map((o) => <div className="form-check" key={o}><input className="form-check-input" type="radio" name="est" id={`o-${o}`} checked={estado === o} onChange={() => { setEstado(o); setErr(''); }} /><label className="form-check-label" htmlFor={`o-${o}`}>{D.TAGS[o][0]}</label></div>)}</div>
          <Field label="Motivo (obligatorio)" error={err} hint={estado ? `Mínimo ${minMotivo} caracteres · ${motivo.trim().length} / 500` : ''}><textarea className={`form-control${inv(err)}`} rows={3} maxLength={500} value={motivo} onChange={(e) => { setMotivo(e.target.value); setErr(''); }} /></Field>
          {estado === 'desistir' || estado === 'desistido' ? <div className="card-tfc danger p-2 small text-danger2 mt-3">Desistir cierra el plan de entregables, cancela los avances pendientes de revisión{asesor ? ` y libera el cupo de ${D.nombreAsesor(asesor)}` : ''}. No se puede revertir sin la coordinación.</div> : null}
          {estado === 'concluido' && <div className="card-tfc soft p-2 small mt-3">Al concluir, el trabajo queda habilitado para programar sustentación y el plan pasa a modo lectura.</div>}
        </Modal>
      )}
      {ret && sol && <ConfirmModal title="Retirar solicitud" danger confirmLabel="Retirar solicitud" onClose={() => setRet(false)} onConfirm={async () => { const r = await withdrawRequest(sol.id); if (!r.ok) return notify('danger', 'No se pudo completar la acción', r.error); setRet(false); notify('success', 'Solicitud retirada', 'Ya puedes solicitar a otro asesor.'); }}>¿Retirar tu solicitud a {D.nombreAsesor(D.byId(db.usuarios, sol.asesorId))}? Podrás enviar otra después.</ConfirmModal>}
    </>
  );
}
