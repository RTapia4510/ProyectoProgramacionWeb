// HU-2 · Equipo de trabajo: búsqueda, incorporación, retiro y responsable.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppProviders.jsx';
import * as D from '../../services/domain.jsx';
import { Avatar, ConfirmModal, EmptyState, Modal, PageHeader } from '../../components/ui.jsx';

export default function Team() {
  const { db, user, addMember, removeMember, setResponsable, searchStudents, notify } = useApp();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [conf, setConf] = useState(null); // {tipo, u}
  const [conflicto, setConflicto] = useState(null); // {u, trabajo}
  const [res, setRes] = useState([]); // resultados de la búsqueda: los calcula la API (incluye si el estudiante está disponible)
  const t = D.trabajoActivo(db, user.id);
  const claveEquipo = t ? t.integrantes.join(',') : '';
  useEffect(() => {
    if (q.trim().length < 3) { setRes([]); return undefined; }
    let vigente = true;
    const espera = setTimeout(async () => { const r = await searchStudents(q.trim()); if (vigente && r.ok) setRes(r.resultados); }, 250);
    return () => { vigente = false; clearTimeout(espera); };
  }, [q, claveEquipo, searchStudents]);
  if (!t) return <div className="card-tfc"><EmptyState title="Aún no tienes trabajo" text="Registra tu trabajo para formar tu equipo." action={<Link className="btn btn-primary" to="/mi-trabajo/nuevo">Registrar mi trabajo</Link>} /></div>;
  const editable = t.responsableId === user.id && D.esVigente(t);

  const agregar = async (u) => {
    const r = await addMember(t.id, u.id);
    if (r.ok) notify('success', 'Integrante agregado', `${D.nombreCompleto(u)} se unió al equipo.`);
    else if (r.conflicto) setConflicto({ u, trabajo: r.conflicto });
    else notify('danger', 'No se pudo agregar', r.error);
  };

  return (
    <>
      <PageHeader crumbs={[['Mi trabajo', '/mi-trabajo'], ['Equipo']]} title="Equipo de trabajo" subtitle="Máximo 3 integrantes. Ninguno puede participar en otro trabajo vigente."
        actions={<><Link to="/mi-trabajo" className="btn btn-link">Volver a la ficha</Link><button className="btn btn-primary" onClick={() => { notify('success', 'Equipo guardado', `${t.integrantes.length} integrante(s) en el trabajo ${t.codigo}.`); nav('/mi-trabajo'); }}>Guardar equipo</button></>} />
      {!editable && <div className="card-tfc warn p-2 small text-warn2 mb-3">Solo el responsable del equipo puede modificarlo mientras el trabajo está vigente.</div>}
      <div className="row g-3">
        <div className="col-lg-6">
          <div className="card-tfc pad h-100">
            <h2 className="mb-3">Buscar estudiante</h2>
            <label className="form-label">Nombre, apellido o código</label>
            <input className="form-control mb-3" placeholder="Escribe al menos 3 caracteres…" value={q} onChange={(e) => setQ(e.target.value)} disabled={!editable} />
            {q.trim().length >= 3 && (
              <div className="card-tfc flat">
                <div className="p-2 px-3 eyebrow border-bottom">Resultados · {res.length} coincidencias</div>
                {res.length === 0 && <div className="p-3 small text-muted2">Ningún estudiante coincide con tu búsqueda.</div>}
                {res.slice(0, 8).map((u) => { const o = !u.disponible; return (
                  <div className="d-flex justify-content-between align-items-center p-2 px-3 border-bottom" key={u.id} style={o ? { background: '#fafaf6' } : null}>
                    <div><div className={o ? 'text-muted2' : 'fw-semibold'}>{D.nombreCompleto(u)}</div><div className="aux">{u.codigo} · {u.carrera} · {u.ciclo} ciclo</div>{o && <div className="aux text-warn2">Ya participa en otro trabajo vigente</div>}</div>
                    {o ? <button className="btn btn-sm btn-outline-secondary" disabled>No disponible</button> : <button className="btn btn-sm btn-outline-primary" disabled={!editable || t.integrantes.length >= 3} onClick={() => agregar(u)}>Agregar</button>}
                  </div>); })}
              </div>
            )}
            <div className="aux mt-3">Solo aparecen estudiantes matriculados en 2026-2 de la Facultad de Ingeniería.</div>
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card-tfc h-100">
            <div className="card-head"><h2 className="mb-0">Integrantes</h2><span className="tag st-ok">{t.integrantes.length} de 3</span></div>
            <div className="px-4">
              {t.integrantes.map((i) => { const u = D.byId(db.usuarios, i); const esR = t.responsableId === i; return (
                <div className="rowline d-flex justify-content-between align-items-center" key={i}>
                  <div className="d-flex gap-3 align-items-center"><Avatar name={D.nombreCompleto(u)} size={40} /><div><div className="fw-semibold">{D.nombreCompleto(u)}</div><div className="aux">{u.codigo} · {u.carrera} · {u.ciclo} ciclo</div></div></div>
                  <div className="d-flex gap-3 align-items-center small">
                    {esR ? <><span className="tag st-warn">Responsable</span>{i === user.id && <span className="text-muted2">Tú</span>}</> : editable && <><button className="btn btn-link btn-sm p-0" onClick={() => setConf({ tipo: 'resp', u })}>Marcar responsable</button><button className="btn btn-link btn-sm p-0 text-danger2" onClick={() => setConf({ tipo: 'retirar', u })}>Retirar</button></>}
                  </div>
                </div>); })}
              {t.integrantes.length < 3 && <div className="rowline text-muted2 d-flex gap-3 align-items-center"><span className="avatar" style={{ width: 40, height: 40, border: '1px dashed var(--c-muted)', background: 'transparent' }}>+</span><div><div>Espacio disponible para un integrante más</div><div className="aux">Búscalo en el panel de la izquierda</div></div></div>}
            </div>
            <div className="card-foot mt-3">El responsable registra los avances y recibe las notificaciones del asesor. Puede transferirse en cualquier momento antes de la sustentación.</div>
          </div>
        </div>
      </div>
      {conf?.tipo === 'retirar' && <ConfirmModal title="Retirar integrante" danger confirmLabel="Retirar" onClose={() => setConf(null)} onConfirm={async () => { const r = await removeMember(t.id, conf.u.id); if (!r.ok) return notify('danger', 'No se pudo completar la acción', r.error); setConf(null); notify('success', 'Integrante retirado', D.nombreCompleto(conf.u)); }}>¿Seguro que deseas retirar a <b>{D.nombreCompleto(conf.u)}</b> del equipo?</ConfirmModal>}
      {conf?.tipo === 'resp' && <ConfirmModal title="Transferir responsabilidad" confirmLabel="Marcar responsable" onClose={() => setConf(null)} onConfirm={async () => { const r = await setResponsable(t.id, conf.u.id); if (!r.ok) return notify('danger', 'No se pudo completar la acción', r.error); setConf(null); notify('success', 'Responsable actualizado', `${D.nombreCompleto(conf.u)} es ahora el responsable.`); }}>Al transferirla, <b>{D.nombreCompleto(conf.u)}</b> registrará los avances y recibirá las notificaciones. Tú dejarás de poder editar el equipo.</ConfirmModal>}
      {conflicto && (
        <Modal title="No se pudo agregar al integrante" onClose={() => setConflicto(null)} footer={<button className="btn btn-primary" onClick={() => setConflicto(null)}>Buscar otro estudiante</button>}>
          <div className="card-tfc warn p-2 small text-warn2 mb-3"><b>{D.nombreCompleto(conflicto.u)}</b> ya participa en el trabajo «{conflicto.trabajo.titulo}», en desarrollo desde el {conflicto.trabajo.registrado.split('-').reverse().join('/')}.</div>
          <div className="small text-muted2">Si el estudiante desistió de su trabajo anterior, la coordinación debe liberarlo antes de agregarlo.</div>
        </Modal>
      )}
    </>
  );
}
