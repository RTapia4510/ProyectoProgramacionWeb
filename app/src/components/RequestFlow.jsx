// HU-3 · Flujo de solicitud de asesoría reutilizable (directorio y ficha del asesor).
import { useState } from 'react';
import { useApp } from '../context/AppProviders.jsx';
import * as D from '../services/domain.jsx';
import { fmt } from '../services/dates.jsx';
import { Field, Modal, Tag } from './ui.jsx';

export function useSolicitud() {
  const { db, user, notify, requestAdvisor, withdrawRequest } = useApp();
  const [modal, setModal] = useState(null); // {tipo, asesor, solicitud}
  const [msg, setMsg] = useState('');
  const [msgErr, setMsgErr] = useState('');
  const trabajo = user && user.rol === 'estudiante' ? D.trabajoActivo(db, user.id) : null;

  const abrir = (a) => {
    if (!trabajo || !D.esVigente(trabajo)) return notify('warning', 'Primero registra tu trabajo', 'Necesitas un trabajo vigente para solicitar asesoría.');
    if (trabajo.responsableId !== user.id) return notify('warning', 'Solo el responsable puede solicitar', 'Pídele al responsable del equipo que envíe la solicitud.');
    if (trabajo.asesorId) return notify('warning', 'Tu trabajo ya tiene asesor', 'Si necesitas cambiarlo, el asesor actual debe terminar la asesoría.');
    const act = D.solicitudActiva(db, trabajo.id);
    if (act) return setModal({ tipo: 'activa', solicitud: act });
    if (D.cupoAsesor(db, a).disponible <= 0) return setModal({ tipo: 'sincupo', asesor: a });
    setMsg(''); setMsgErr(''); setModal({ tipo: 'solicitar', asesor: a });
  };
  const enviar = async () => {
    const m = msg.trim();
    if (m.length < 20) return setMsgErr(`Explica tu elección en al menos 20 caracteres · ${m.length} / 600`);
    const r = await requestAdvisor(trabajo.id, modal.asesor.id, m);
    if (r.ok) { setModal(null); notify('success', 'Solicitud enviada', `Se notificó a ${D.nombreAsesor(modal.asesor)}. Mientras esté pendiente no podrás solicitar a otro asesor.`); }
    else if (r.error === 'sincupo') setModal({ tipo: 'sincupo', asesor: modal.asesor });
    else if (r.error === 'activa') setModal({ tipo: 'activa', solicitud: r.solicitud });
    else notify('danger', 'No se pudo enviar la solicitud', r.error);
  };
  const alternativas = modal?.tipo === 'sincupo' && trabajo
    ? db.usuarios.filter((a) => a.rol === 'asesor' && a.estado === 'activo' && a.id !== modal.asesor.id && a.lineas.includes(trabajo.linea) && D.cupoAsesor(db, a).disponible > 0).slice(0, 2) : [];

  const node = (
    <>
      {modal?.tipo === 'solicitar' && (
        <Modal title="Solicitar asesoría" onClose={() => setModal(null)} footer={<><button className="btn btn-link" onClick={() => setModal(null)}>Cancelar</button><button className="btn btn-primary" onClick={enviar}>Enviar solicitud</button></>}>
          <div className="aux mb-2">{D.nombreAsesor(modal.asesor)} · cupo {D.cupoAsesor(db, modal.asesor).disponible} de {modal.asesor.cupoMax}</div>
          <div className="card-tfc flat p-3 mb-3"><div className="eyebrow">Tu trabajo</div><div className="serif">{trabajo.titulo}</div><div className="aux">{trabajo.linea} · {trabajo.carrera} · equipo de {trabajo.integrantes.length} integrantes</div></div>
          <Field label="Mensaje de sustento" error={msgErr} hint={`Explica por qué elegiste a este asesor · ${msg.trim().length} / 600`}>
            <textarea className={`form-control${msgErr ? ' is-invalid' : ''}`} rows={4} maxLength={600} value={msg} onChange={(e) => { setMsg(e.target.value); setMsgErr(''); }} />
          </Field>
          <div className="card-tfc soft p-2 small mt-3">Solo se admite una solicitud activa por trabajo. Mientras esté pendiente no podrás solicitar a otro asesor.</div>
        </Modal>
      )}
      {modal?.tipo === 'activa' && (
        <Modal title="Ya tienes una solicitud activa" onClose={() => setModal(null)} footer={<><button className="btn btn-link" onClick={() => setModal(null)}>Cerrar</button><button className="btn btn-outline-danger" onClick={async () => { const r = await withdrawRequest(modal.solicitud.id); if (!r.ok) return notify('danger', 'No se pudo completar la acción', r.error); setModal(null); notify('success', 'Solicitud retirada', 'Ya puedes solicitar a otro asesor.'); }}>Retirar solicitud</button></>}>
          <div className="card-tfc warn p-2 small text-warn2 mb-3">Enviaste una solicitud a {D.nombreAsesor(D.byId(db.usuarios, modal.solicitud.asesorId))} el {fmt(modal.solicitud.fecha)} y aún está pendiente. Debes retirarla antes de solicitar a otro asesor.</div>
          <div className="card-tfc p-3 d-flex justify-content-between"><div><b>{D.nombreAsesor(D.byId(db.usuarios, modal.solicitud.asesorId))}</b><div className="aux">Enviada el {fmt(modal.solicitud.fecha)} · {D.diffDays(D.HOY, modal.solicitud.fecha)} días en espera</div></div><Tag k="pendiente" /></div>
        </Modal>
      )}
      {modal?.tipo === 'sincupo' && (
        <Modal title="Este asesor no tiene cupo" onClose={() => setModal(null)} footer={<button className="btn btn-link" onClick={() => setModal(null)}>Cerrar</button>}>
          <div className="card-tfc danger p-2 small text-danger2 mb-3">{D.nombreAsesor(modal.asesor)} ocupó sus {modal.asesor.cupoMax} cupos. No es posible enviar la solicitud.</div>
          {alternativas.length > 0 && <p className="text-muted2">Otros asesores de {trabajo.linea} con cupo disponible:</p>}
          {alternativas.map((a) => (
            <div className="card-tfc p-3 d-flex justify-content-between align-items-center mb-2" key={a.id}><div><b>{D.nombreAsesor(a)}</b><div className="aux">Cupo {D.cupoAsesor(db, a).disponible} de {a.cupoMax}</div></div><button className="btn btn-outline-primary btn-sm" onClick={() => abrir(a)}>Solicitar</button></div>
          ))}
        </Modal>
      )}
    </>
  );
  return { abrir, node, trabajo };
}
