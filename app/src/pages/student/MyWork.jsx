// HU-2 · Ficha del trabajo (propuesta sin asesor, en desarrollo con asesor, concluido/desistido).
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { ETAPAS } from '../../data/seed.js';
import * as D from '../../services/domain.js';
import { fmt } from '../../services/dates.js';
import { Avatar, ConfirmModal, EmptyState, Field, Modal, Progress, Tag, inv } from '../../components/ui.jsx';
import {
  ClosedWorkSideCard,
  NoAdvisorCard,
  ReadOnlyPlanCard,
  TeamChipsCard,
  TeamSideCard,
  WorkSummaryCard,
} from '../../components/WorkDetailPanels.jsx';

const avisoA = (a) => (!a ? 'Se notificó a la coordinación.' : `Se notificó ${a.titulo === 'Dra.' ? 'a la asesora' : 'al asesor'} y a la coordinación.`);
const plural = (n, uno, varios) => (n === 1 ? uno : varios);

export default function MyWork() {
  const { db, user, changeWorkState, withdrawRequest, notify } = useApp();
  const nav = useNavigate();
  const [modal, setModal] = useState(false);
  const [estado, setEstado] = useState('');
  const [motivo, setMotivo] = useState('');
  const [err, setErr] = useState('');
  const [retiro, setRetiro] = useState(null);

  const t = D.trabajoActivo(db, user.id);
  if (!t) {
    return (
      <div className="card-tfc">
        <EmptyState
          title="Aún no registras tu trabajo"
          text="Registra tu propuesta para formar tu equipo, solicitar asesor y recibir tu plan de entregables."
          action={<Link to="/mi-trabajo/nuevo" className="btn btn-primary">Registrar mi trabajo</Link>}
        />
      </div>
    );
  }

  const vigente = D.esVigente(t);
  const resp = t.responsableId === user.id;
  const pct = D.avanceTrabajo(db, t.id);
  const es = D.entregablesDe(db, t.id);
  const aprobados = es.filter((e) => D.aprobadoE(db, e)).length;
  const prox = D.proximoVencimiento(db, t.id);
  const al = D.alertasTrabajo(db, t.id);
  const asesor = D.byId(db.usuarios, t.asesorId);
  const aceptada = db.solicitudes.find((s) => s.trabajoId === t.id && s.asesorId === t.asesorId && s.estado === 'aceptada');
  const sol = D.solicitudActiva(db, t.id);
  const sust = D.sustDe(db, t.id);
  const etapa = D.etapaActual();
  const cierreAsignacion = ETAPAS[1].fin;
  const diasAsignacion = D.diffDays(cierreAsignacion, D.HOY);
  const miembros = t.integrantes.map((i) => D.byId(db.usuarios, i)).filter(Boolean);
  const sugeridos = db.usuarios
    .filter((u) => u.rol === 'asesor' && u.estado === 'activo' && u.lineas.includes(t.linea))
    .map((a) => ({ a, c: D.cupoAsesor(db, a) }))
    .filter((x) => x.c.disponible > 0)
    .slice(0, 3);
  const opciones = t.estado === 'propuesta' ? ['desistido'] : ['concluido', 'desistido'];
  const minMotivo = estado === 'desistido' ? 40 : 10;
  const soloResp = resp ? undefined : 'Solo el responsable del equipo puede hacerlo';
  const solicitudPendiente = sol && D.byId(db.usuarios, sol.asesorId);

  const abrirCambio = () => {
    setErr('');
    setMotivo('');
    setEstado(opciones.length === 1 ? opciones[0] : '');
    setModal(true);
  };

  const confirmar = async () => {
    if (!estado) return setErr('Selecciona el nuevo estado');
    if (motivo.trim().length < minMotivo) {
      return setErr(`Motivo obligatorio: mínimo ${minMotivo} caracteres · ${motivo.trim().length} / 500`);
    }
    const r = await changeWorkState(t.id, estado, motivo.trim());
    if (!r.ok) {
      setModal(false);
      return notify('danger', 'No se pudo actualizar el estado', r.error);
    }
    setModal(false);
    setEstado('');
    setMotivo('');
    notify('success', `Estado actualizado a ${D.TAGS[estado][0]}`, avisoA(asesor));
  };

  const textoAvance = !es.length
    ? (vigente ? 'El plan de entregables se habilita cuando un asesor acepte' : 'El trabajo se cerró sin plan de entregables')
    : !vigente
      ? `${aprobados} de ${es.length} entregables aprobados · la ficha y el plan quedan en modo lectura`
      : `${aprobados} de ${es.length} entregables aprobados${prox ? ` · próximo vencimiento ${fmt(prox)}` : ''}`;

  return (
    <>
      <div className="card-tfc pad mb-3">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div className="flex-grow-1" style={{ minWidth: 280, maxWidth: '100%' }}>
            <div className="d-flex align-items-center gap-2 mb-2">
              <Tag k={t.estado} />
              <span className="aux">
                {t.cerradoEn && !vigente ? `Cerrado el ${fmt(t.cerradoEn)}` : `Registrado el ${fmt(t.registrado)}`} · código {t.codigo}
              </span>
            </div>
            <h1 className="mb-1 text-break">{t.titulo}</h1>
            <div className="text-muted2">
              {t.linea} · {t.carrera}{asesor && !vigente ? ` · asesor ${D.nombreAsesor(asesor)}` : ''}
            </div>
          </div>
          <div className="d-flex gap-2 align-items-start flex-wrap">
            <button
              className="btn btn-outline-primary"
              disabled={!vigente || !resp}
              title={vigente ? soloResp : 'El trabajo ya no está vigente'}
              onClick={() => nav('/mi-trabajo/editar')}
            >
              Editar ficha
            </button>
            {vigente && (
              <button className="btn btn-outline-danger" disabled={!resp} title={soloResp} onClick={abrirCambio}>
                Cambiar estado
              </button>
            )}
            {!vigente && sust && (
              <Link to="/mi-sustentacion" className="btn btn-primary">Ver mi sustentación</Link>
            )}
          </div>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-3 border-top mt-3 pt-3">
          <span className="eyebrow">Avance</span>
          <Progress value={pct} className="flex-grow-1" tone={pct === 100 ? 'ok' : ''} />
          <span className="pct" style={pct === 100 ? { color: 'var(--c-success)' } : null}>{pct}%</span>
          <span className="aux">{textoAvance}</span>
        </div>
      </div>

      {!vigente ? (
        <div className="row g-3">
          <div className="col-lg-8 d-flex flex-column gap-3">
            <ReadOnlyPlanCard db={db} entregables={es} />
            <WorkSummaryCard trabajo={t} vigente={vigente} miembros={miembros} />
          </div>
          <div className="col-lg-4">
            <ClosedWorkSideCard db={db} trabajo={t} sust={sust} />
          </div>
        </div>
      ) : asesor ? (
        <div className="row g-3">
          <div className="col-lg-8 d-flex flex-column gap-3">
            <WorkSummaryCard trabajo={t} vigente={vigente} miembros={miembros} />
            <TeamChipsCard miembros={miembros} responsableId={t.responsableId} />
          </div>
          <div className="col-lg-4 d-grid gap-3 align-content-start">
            <div className="card-tfc pad">
              <div className="eyebrow mb-2">{asesor.titulo === 'Dra.' ? 'Asesora asignada' : 'Asesor asignado'}</div>
              <div className="d-flex gap-3 align-items-center mb-2">
                <Avatar name={D.nombreAsesor(asesor)} size={44} />
                <div>
                  <div className="fw-semibold">{D.nombreAsesor(asesor)}</div>
                  <div className="aux">{asesor.departamento}</div>
                </div>
              </div>
              <div className="aux mb-3">
                {aceptada ? `Asesoría aceptada el ${fmt(aceptada.fechaResolucion)} · responde` : 'Responde'} en {asesor.tiempoRevision} días en promedio
              </div>
              <Link to="/asesores" className="btn btn-outline-primary w-100">Ver directorio de asesores</Link>
            </div>
            {al.vencidos.length > 0 && (
              <div className="card-tfc warn pad">
                <div className="fw-bold text-warn2">
                  {plural(al.vencidos.length, 'Entregable vencido', `${al.vencidos.length} entregables vencidos`)}
                </div>
                <div className="small text-warn2 my-2">
                  {al.vencidos[0].e.nombre} · venció el {fmt(al.vencidos[0].e.fechaLimite)}
                  {al.vencidos.length > 1 ? ` (y ${al.vencidos.length - 1} más)` : ''}
                </div>
                <Link to="/entregables" className="btn btn-warn w-100">Registrar avance ahora</Link>
              </div>
            )}
            <div className="card-tfc pad">
              <div className="eyebrow mb-2">Accesos rápidos</div>
              <div className="d-grid gap-2">
                <Link to="/entregables" className="btn btn-primary">Plan de entregables</Link>
                <Link to="/retroalimentacion" className="btn btn-outline-primary">Retroalimentación</Link>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="row g-3">
          <div className="col-lg-8 d-flex flex-column gap-3">
            <NoAdvisorCard
              trabajo={t}
              solicitud={sol}
              asesorSolicitud={solicitudPendiente}
              esResponsable={resp}
              onRetirar={setRetiro}
            />
            <WorkSummaryCard trabajo={t} vigente={vigente} miembros={miembros} />
          </div>
          <div className="col-lg-4 d-grid gap-3 align-content-start">
            <TeamSideCard miembros={miembros} responsableId={t.responsableId} />
            {etapa.n <= 2 ? (
              <div className="card-tfc soft pad">
                <div className="fw-bold mb-1">Plazo de la etapa 2</div>
                <div className="small">
                  La asignación de asesores cierra el {fmt(cierreAsignacion)}. {diasAsignacion > 0 ? `${plural(diasAsignacion, 'Falta', 'Faltan')} ${diasAsignacion} ${plural(diasAsignacion, 'día', 'días')}.` : 'Cierra hoy.'}
                </div>
              </div>
            ) : (
              <div className="card-tfc warn pad">
                <div className="fw-bold text-warn2 mb-1">Asignación cerrada</div>
                <div className="small text-warn2">
                  La etapa de asignación cerró el {fmt(cierreAsignacion)}. Escribe a tfc@ulima.edu.pe para pedir asesor.
                </div>
              </div>
            )}
            {sugeridos.length > 0 && (
              <div className="card-tfc pad">
                <div className="eyebrow mb-2">Asesores sugeridos</div>
                {sugeridos.map(({ a, c }) => (
                  <div className="small rowline" key={a.id}>
                    {D.nombreAsesor(a)} · cupo {c.disponible} de {c.max}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="d-flex flex-wrap gap-3 small fw-semibold mt-3">
        <Link to="/mis-trabajos">Ver todos mis trabajos</Link>
        <Link to="/mi-trabajo/consolidado">Vista consolidada del trabajo</Link>
      </div>

      {modal && (
        <Modal
          title="Cambiar estado del trabajo"
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-link" onClick={() => setModal(false)}>Cancelar</button>
              <button className={`btn ${estado === 'desistido' ? 'btn-danger' : 'btn-primary'}`} onClick={confirmar}>
                {estado === 'desistido' ? 'Desistir del trabajo' : estado === 'concluido' ? 'Marcar concluido' : 'Confirmar'}
              </button>
            </>
          }
        >
          <div className="card-tfc flat p-2 mb-3 d-flex gap-2 align-items-center">
            <Tag k={t.estado} /> → {estado ? <Tag k={estado} /> : <span className="aux">elige un estado</span>}
          </div>
          {opciones.length > 1 && (
            <div className="mb-3">
              {opciones.map((o) => (
                <div className="form-check" key={o}>
                  <input
                    className="form-check-input"
                    type="radio"
                    name="est"
                    id={`o-${o}`}
                    checked={estado === o}
                    onChange={() => { setEstado(o); setErr(''); }}
                  />
                  <label className="form-check-label" htmlFor={`o-${o}`}>{D.TAGS[o][0]}</label>
                </div>
              ))}
            </div>
          )}
          <Field label="Motivo (obligatorio)" error={err} hint={estado ? `Mínimo ${minMotivo} caracteres · ${motivo.trim().length} / 500` : ''}>
            <textarea
              className={`form-control${inv(err)}`}
              rows={3}
              maxLength={500}
              value={motivo}
              onChange={(e) => { setMotivo(e.target.value); setErr(''); }}
            />
          </Field>
          {estado === 'desistido' && (
            <div className="card-tfc danger p-2 small text-danger2 mt-3">
              Desistir cierra el plan de entregables, cancela los avances pendientes de revisión{asesor ? ` y libera el cupo de ${D.nombreAsesor(asesor)}` : ''}. No se puede revertir sin la coordinación.
            </div>
          )}
          {estado === 'concluido' && (
            <div className="card-tfc soft p-2 small mt-3">
              Al concluir, el trabajo queda habilitado para programar sustentación y el plan pasa a modo lectura.
            </div>
          )}
        </Modal>
      )}

      {retiro && (
        <ConfirmModal
          title="Retirar solicitud"
          danger
          confirmLabel="Retirar solicitud"
          onClose={() => setRetiro(null)}
          onConfirm={() => {
            withdrawRequest(retiro.id);
            setRetiro(null);
            notify('success', 'Solicitud retirada', 'Ya puedes solicitar a otro asesor.');
          }}
        >
          ¿Seguro que deseas retirar tu solicitud a <b>{solicitudPendiente ? D.nombreAsesor(solicitudPendiente) : 'el asesor'}</b>? Podrás enviar una nueva a otro asesor.
        </ConfirmModal>
      )}
    </>
  );
}