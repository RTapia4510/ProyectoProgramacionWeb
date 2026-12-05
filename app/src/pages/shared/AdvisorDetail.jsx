// HU-3 · Ficha pública del asesor: líneas, experiencia, cupo máximo y disponible; el estudiante puede solicitar asesoría.
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppProviders.jsx';
import * as D from '../../services/domain.jsx';
import { Avatar, EmptyState, LineTags, PageHeader, Progress } from '../../components/ui.jsx';
import { useSolicitud } from '../../components/RequestFlow.jsx';

export default function AdvisorDetail() {
  const { db, user } = useApp();
  const { id } = useParams();
  const { abrir, node, trabajo } = useSolicitud();
  const encontrado = D.byId(db.usuarios, id);

  if (!encontrado || encontrado.rol !== 'asesor' || encontrado.estado !== 'activo') {
    return <div className="card-tfc"><EmptyState title="Asesor no encontrado" text="La ficha no existe o el asesor aún no está habilitado." action={<Link to="/asesores" className="btn btn-primary">Volver al directorio</Link>} /></div>;
  }

  const a = {
    ...encontrado,
    lineas: Array.isArray(encontrado.lineas) ? encontrado.lineas : [],
    experiencia: typeof encontrado.experiencia === 'string' ? encontrado.experiencia : '',
    asesorados: Number(encontrado.asesorados) || 0,
    concluidos: Number(encontrado.concluidos) || 0,
    jurados: Number(encontrado.jurados) || 0,
    tiempoRevision: Number(encontrado.tiempoRevision) || 0,
    grado: encontrado.grado || 'Grado no registrado',
    departamento: encontrado.departamento || 'No especificado'
  };

  const c = D.cupoAsesor(db, a);
  const propia = user && user.id === a.id;
  const aCargo = c.cargo;
  const coincide = Boolean(trabajo && a.lineas.includes(trabajo.linea));
  const act = trabajo && D.solicitudActiva(db, trabajo.id);

  return (
    <>
      <PageHeader crumbs={[['Directorio de asesores', '/asesores'], [D.nombreAsesor(a)]]} title={`Ficha de ${D.nombreAsesor(a)}`} subtitle="Información pública del asesor." actions={propia ? <Link to="/asesor/ficha" className="btn btn-outline-primary">Editar mi ficha</Link> : <Link to="/asesores" className="btn btn-outline-primary">Volver al directorio</Link>} />
      <div className="row g-3">
        <div className="col-lg-8 d-grid gap-3 align-content-start">
          <div className="card-tfc pad d-flex gap-4 align-items-center flex-wrap">
            <Avatar name={D.nombreAsesor(a)} size={88} />
            <div><h2 className="mb-1">{D.nombreAsesor(a)}</h2><div className="text-muted2 mb-2">{a.grado} · Departamento de {a.departamento}{user ? ` · ${a.email}` : ''}</div><div className="eyebrow mb-1">Líneas de investigación</div><LineTags items={a.lineas} /></div>
          </div>
          <div className="card-tfc pad"><h2 className="mb-2">Experiencia</h2><p>{a.experiencia}</p>
            <div className="row border-top pt-3">{[['Trabajos asesorados', a.asesorados], ['Concluidos', a.concluidos], ['Tiempo de revisión', `${a.tiempoRevision} días`], ['Sustentaciones como jurado', (a.jurados || 0) + D.juradosCiclo(db, a)]].map(([l, v]) => <div className="col-6 col-md-3" key={l}><div className="eyebrow">{l}</div><div className="serif fs-3">{v}</div></div>)}</div></div>
        </div>
        <div className="col-lg-4 d-grid gap-3 align-content-start">
          <div className="card-tfc pad"><div className="eyebrow mb-2">Cupo de asesoría</div>
            <div className="stat-big">{c.disponible} <span className="fs-6 text-muted2 fw-normal" style={{ fontFamily: 'Inter' }}>disponibles de {c.max}</span></div>
            <Progress value={c.max ? (c.ocupados * 100) / c.max : 0} className="my-2" tone={c.disponible === 0 ? 'danger' : ''} />
            <div className="aux">{c.ocupados} trabajos a cargo · {aCargo} en curso este semestre</div>
            {!user && <Link to="/login" className="btn btn-outline-primary w-100 mt-3">Inicia sesión para solicitar</Link>}
            {user?.rol === 'estudiante' && (
              <>
                <button className="btn btn-primary w-100 mt-3" disabled={c.disponible === 0} onClick={() => abrir(a)}>{c.disponible === 0 ? 'Sin cupo disponible' : 'Solicitar asesoría'}</button>
                {trabajo && !coincide && D.esVigente(trabajo) && <div className="aux text-warn2 mt-2">Tu trabajo es de «{trabajo.linea}», una línea que este asesor no declara.</div>}
                {act && <div className="aux mt-2">Ya tienes una solicitud pendiente con {D.nombreAsesor(D.byId(db.usuarios, act.asesorId))}.</div>}
              </>
            )}
          </div>
          <div className="card-tfc flat pad"><div className="eyebrow mb-1">Visibilidad</div><div className="small text-muted2">El asesor solo recibe solicitudes de las líneas declaradas en su ficha. Si su cupo llega a 0, deja de aparecer en el filtro «Solo con cupo».</div></div>
        </div>
      </div>
      {node}
    </>
  );
}
