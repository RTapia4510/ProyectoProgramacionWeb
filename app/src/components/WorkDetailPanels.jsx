// Subcomponentes de detalle de ficha de trabajo (HU-2).
import { Link } from 'react-router-dom';
import { SALA_LABEL, VENTANA_SUST } from '../data/seed.js';
import * as D from '../services/domain.js';
import { fmt } from '../services/dates.js';
import { Avatar, LineTags, Tag } from './ui.jsx';

const corto = (s) => fmt(s).slice(0, 5);
const COLOR_ESTADO = {
  aprobado: 'var(--c-success)',
  vencido: 'var(--c-danger)',
  retraso: 'var(--c-warning)',
  observado: 'var(--c-accent)',
  entregado: 'var(--c-info)',
  pendiente: 'var(--c-border)',
};

export function WorkSummaryCard({ trabajo, vigente, miembros }) {
  return (
    <div className="card-tfc pad">
      <h2 className="mb-2">Resumen</h2>
      <p className="text-break">{trabajo.resumen}</p>
      {trabajo.objetivos && (
        <>
          <div className="eyebrow mb-1">Objetivos</div>
          <p className="small text-break">{trabajo.objetivos}</p>
        </>
      )}
      <div className="text-break">
        <LineTags items={trabajo.palabras} />
      </div>
      {!vigente && (
        <div className="border-top mt-3 pt-3">
          <div className="eyebrow mb-1">Equipo</div>
          <div>
            {miembros.map((u, i) => (
              <span key={u.id}>
                {i > 0 && ' · '}
                {D.nombreCompleto(u)}
                {u.id === trabajo.responsableId ? ' (responsable)' : ''}
              </span>
            ))}
          </div>
          {trabajo.motivoEstado && (
            <>
              <div className="eyebrow mt-3 mb-1">Motivo del cambio de estado</div>
              <div className="small text-break">{trabajo.motivoEstado}</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function NoAdvisorCard({ trabajo, solicitud, asesorSolicitud, esResponsable, onRetirar }) {
  return (
    <div className="card-tfc dashed pad text-center">
      <div className="empty ok py-3">
        <div className="icon">＋</div>
        <h2 className="mb-2">
          {solicitud ? 'Solicitud de asesoría pendiente' : 'Aún no tienes asesor'}
        </h2>
        {solicitud ? (
          <>
            <p className="text-muted2">
              Enviaste una solicitud a {D.nombreAsesor(asesorSolicitud)} el {fmt(solicitud.fecha)}. Te avisaremos cuando responda.
            </p>
            <button
              className="btn btn-outline-danger"
              disabled={!esResponsable}
              title={esResponsable ? undefined : 'Solo el responsable del equipo puede hacerlo'}
              onClick={() => onRetirar(solicitud)}
            >
              Retirar solicitud
            </button>
          </>
        ) : (
          <>
            <p className="text-muted2 mx-auto" style={{ maxWidth: 460 }}>
              Elige un asesor del directorio entre quienes tengan cupo en {trabajo.linea}. Solo puedes mantener una solicitud activa por trabajo.
            </p>
            <Link to="/asesores" className="btn btn-primary">
              Buscar asesor con cupo
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export function TeamSideCard({ miembros, responsableId }) {
  return (
    <div className="card-tfc pad">
      <div className="eyebrow mb-3">Equipo</div>
      {miembros.map((u) => (
        <div className="d-flex gap-2 align-items-center mb-3" key={u.id}>
          <Avatar name={D.nombreCompleto(u)} size={32} />
          <div>
            <div className="fw-semibold small">{D.nombreCompleto(u)}</div>
            <div className="aux">{u.id === responsableId ? 'Responsable' : 'Integrante'}</div>
          </div>
        </div>
      ))}
      <div className="border-top pt-2">
        <Link to="/mi-trabajo/equipo" className="small fw-semibold">
          Gestionar equipo
        </Link>
      </div>
    </div>
  );
}

export function TeamChipsCard({ miembros, responsableId }) {
  return (
    <div className="card-tfc pad flex-grow-1">
      <div className="d-flex justify-content-between mb-3">
        <h2 className="mb-0">Equipo</h2>
        <Link to="/mi-trabajo/equipo" className="fw-semibold">
          Gestionar equipo
        </Link>
      </div>
      <div className="d-flex flex-wrap gap-2">
        {miembros.map((u) => (
          <div className="card-tfc p-2 px-3 d-flex gap-2 align-items-center" key={u.id}>
            <Avatar name={D.nombreCompleto(u)} size={28} />
            <span className="small">
              {D.nombreCompleto(u)} · {u.codigo}
            </span>
            {responsableId === u.id && <span className="tag st-warn">Responsable</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReadOnlyPlanCard({ db, entregables }) {
  if (!entregables.length) return null;
  return (
    <div className="card-tfc pad">
      <h2 className="mb-3">Plan de entregables · modo lectura</h2>
      <div className="row row-cols-1 row-cols-md-3 row-cols-xl-5 g-3">
        {entregables.map((e) => {
          const i = D.infoEntregable(db, e, entregables);
          return (
            <div className="col" key={e.id}>
              <div style={{ borderTop: `3px solid ${COLOR_ESTADO[i.estado]}` }} className="pt-2">
                <Tag k={i.estado} />
                <div className="small fw-semibold mt-1">
                  {e.orden}. {e.nombre}
                </div>
                <div className="aux">
                  {e.peso} · {corto(e.fechaLimite)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="aux mt-3">
        Ya no se admiten nuevos avances. El historial de versiones y los comentarios siguen disponibles.
      </div>
    </div>
  );
}

export function ClosedWorkSideCard({ db, trabajo, sust }) {
  if (sust) {
    const pabellon = (SALA_LABEL[sust.sala] || '').split(' · ')[1];
    return (
      <div className="card-tfc soft pad d-flex flex-column h-100">
        <div className="eyebrow mb-1">Sustentación {D.TAGS[sust.estado][0].toLowerCase()}</div>
        <div className="serif fs-3 mb-1">
          {fmt(sust.fecha)} · {sust.hora}
        </div>
        <div className="mb-3">
          Sala {sust.sala}
          {pabellon ? `, ${pabellon}` : ''} · modalidad {sust.modalidad.toLowerCase()}
        </div>
        <div className="card-tfc p-3 mb-3">
          <div className="eyebrow mb-2">Jurado</div>
          {sust.jurado.length === 0 && (
            <div className="small text-muted2">La coordinación aún está conformando el jurado.</div>
          )}
          {sust.jurado.map((id) => (
            <div className="d-flex justify-content-between align-items-center mb-1" key={id}>
              <span className="small">{D.nombreAsesor(D.byId(db.usuarios, id))}</span>
              {id === sust.presidenteId && <span className="tag st-warn">Presidente</span>}
            </div>
          ))}
        </div>
        <div className="small mb-3">
          Presenta el informe final impreso en la oficina TFC al menos 5 días hábiles antes.
        </div>
        <Link to="/mi-sustentacion" className="btn btn-primary w-100 mt-auto">
          Ver detalle de mi sustentación
        </Link>
      </div>
    );
  }

  if (trabajo.estado === 'concluido') {
    return (
      <div className="card-tfc soft pad">
        <div className="eyebrow mb-1">Sustentación</div>
        <div className="fw-semibold mb-1">Aún sin fecha</div>
        <div className="small">
          La coordinación programa las sustentaciones entre el {fmt(VENTANA_SUST.ini)} y el {fmt(VENTANA_SUST.fin)}. Te avisaremos con la fecha, hora, sala y jurado.
        </div>
      </div>
    );
  }

  return (
    <div className="card-tfc danger pad">
      <div className="eyebrow mb-1 text-danger2">Trabajo desistido</div>
      <div className="small mb-3">
        Cerraste este trabajo el {fmt(trabajo.cerradoEn)}. Puedes registrar uno nuevo cuando lo necesites.
      </div>
      <Link to="/mi-trabajo/nuevo" className="btn btn-primary w-100">
        Registrar un nuevo trabajo
      </Link>
    </div>
  );
}