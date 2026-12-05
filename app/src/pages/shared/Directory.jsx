// HU-3 · Directorio de asesores (lectura para visitantes; el estudiante puede solicitar asesoría).
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppProviders.jsx';
import { DEPARTAMENTOS, LINEAS } from '../../data/catalogos.jsx';
import * as D from '../../services/domain.jsx';
import { fmt } from '../../services/dates.jsx';
import { Avatar, EmptyState, Field, LineTags, PageHeader, Pager } from '../../components/ui.jsx';
import { useSolicitud } from '../../components/RequestFlow.jsx';

const POR_PAG = 6;

export default function Directory() {
  const { db, user } = useApp();
  const { abrir, node, trabajo } = useSolicitud();
  const [q, setQ] = useState('');
  const [linea, setLinea] = useState(trabajo && D.esVigente(trabajo) ? trabajo.linea : '');
  const [depto, setDepto] = useState('');
  const [soloCupo, setSoloCupo] = useState(true);
  const [orden, setOrden] = useState('cupo');
  const [page, setPage] = useState(1);

  const todos = useMemo(() =>
    db.usuarios
      .filter((u) => u.rol === 'asesor' && u.estado === 'activo')
      .map((a) => {
        const asesor = {
          ...a,
          lineas: Array.isArray(a.lineas) ? a.lineas : [],
          experiencia: typeof a.experiencia === 'string' ? a.experiencia : '',
          asesorados: Number(a.asesorados) || 0,
          apellidos: a.apellidos || ''
        };

        return {
          a: asesor,
          c: D.cupoAsesor(db, asesor)
        };
      }),
    [db]
  );
  const lista = useMemo(() => {
    const r = todos.filter(({ a, c }) =>
      (!q || D.nombreCompleto(a).toLowerCase().includes(q.toLowerCase())) && (!linea || a.lineas.includes(linea)) && (!depto || a.departamento === depto) && (!soloCupo || c.disponible > 0));
    return r.sort((x, y) => (orden === 'nombre' ? x.a.apellidos.localeCompare(y.a.apellidos) : orden === 'experiencia' ? y.a.asesorados - x.a.asesorados : y.c.disponible - x.c.disponible));
  }, [todos, q, linea, depto, soloCupo, orden]);
  const pages = Math.max(1, Math.ceil(lista.length / POR_PAG));
  const p = Math.min(page, pages);
  const pag = lista.slice((p - 1) * POR_PAG, p * POR_PAG);
  const filtros = [linea && ['linea', linea], depto && ['depto', depto], soloCupo && ['cupo', 'Solo con cupo']].filter(Boolean);
  const limpiar = () => { setQ(''); setLinea(''); setDepto(''); setSoloCupo(false); setPage(1); };
  const quitar = (k) => { if (k === 'linea') setLinea(''); if (k === 'depto') setDepto(''); if (k === 'cupo') setSoloCupo(false); setPage(1); };
  const etapa = D.etapaActual();

  return (
    <>
      <PageHeader crumbs={[['Inicio', '/'], ['Directorio de asesores']]} title="Directorio de asesores"
        subtitle={`${todos.length} asesores · ${todos.filter((x) => x.c.disponible > 0).length} con cupo disponible · ${lista.length} coinciden con tus filtros`}
        actions={<Field label="Ordenar por"><select className="form-select" value={orden} onChange={(e) => setOrden(e.target.value)}><option value="cupo">Cupo disponible</option><option value="nombre">Apellido</option><option value="experiencia">Trabajos asesorados</option></select></Field>} />
      {user?.rol === 'estudiante' && <div className="aux mb-2">Asignación de asesores {etapa.n === 2 ? `cierra el ${fmt(etapa.fin)}` : 'según el cronograma 2026-2'}.</div>}
      <div className="card-tfc pad mb-2">
        <div className="row g-3 align-items-end">
          <Field className="col-lg-5" label="Buscar"><input className="form-control" placeholder="Nombre del asesor…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></Field>
          <Field className="col-md-6 col-lg-3" label="Línea de investigación"><select className="form-select" value={linea} onChange={(e) => { setLinea(e.target.value); setPage(1); }}><option value="">Todas</option>{LINEAS.map((l) => <option key={l}>{l}</option>)}</select></Field>
          <Field className="col-md-6 col-lg-2" label="Departamento"><select className="form-select" value={depto} onChange={(e) => { setDepto(e.target.value); setPage(1); }}><option value="">Todos</option>{DEPARTAMENTOS.map((l) => <option key={l}>{l}</option>)}</select></Field>
          <div className="col-lg-2"><div className="form-check mb-2"><input className="form-check-input" type="checkbox" id="solo" checked={soloCupo} onChange={(e) => { setSoloCupo(e.target.checked); setPage(1); }} /><label className="form-check-label" htmlFor="solo">Solo con cupo</label></div></div>
        </div>
      </div>
      {filtros.length > 0 && (
        <div className="d-flex flex-wrap align-items-center gap-2 mb-3 small">
          <span className="eyebrow">Filtros activos</span>
          {filtros.map(([k, l]) => <span className="line-tag m-0" key={k}>{l} <button className="btn btn-sm p-0 ms-1" onClick={() => quitar(k)} aria-label={`Quitar ${l}`}>×</button></span>)}
          <button className="btn btn-link btn-sm p-0" onClick={limpiar}>Limpiar todo</button>
        </div>
      )}

      {lista.length === 0 ? (
        <div className="card-tfc"><EmptyState title="Ningún asesor coincide" text="No hay asesores con estos filtros. Prueba quitando algún filtro." action={<button className="btn btn-outline-primary" onClick={limpiar}>Quitar filtros</button>} /></div>
      ) : (
        <div className="row g-3">
          {pag.map(({ a, c }) => (
            <div className="col-md-6 col-xl-4" key={a.id}>
              <div className={`card-tfc pad h-100 d-flex flex-column ${c.disponible === 0 ? 'dim' : ''}`}>
                <div className="d-flex gap-3 align-items-center mb-2"><Avatar name={D.nombreAsesor(a)} size={44} /><div><Link to={`/asesores/${a.id}`} className="fw-semibold text-reset">{D.nombreAsesor(a)}</Link><div className="aux">{a.departamento}</div></div></div>
                <LineTags items={a.lineas} />
                {c.disponible === 0
                  ? <div className="card-tfc warn p-2 small text-warn2 mb-2">Sin cupo disponible · {c.max} de {c.max} ocupados</div>
                  : <div className="small text-muted2 mb-2">{a.experiencia?.split('.')[0] || 'Experiencia no registrada'} · {a.asesorados ?? 0} trabajos asesorados</div>}
                <div className="mt-auto d-flex justify-content-between align-items-center border-top pt-3 gap-2">
                  <span className="small">Cupo <b className={c.disponible ? 'text-ok' : ''}>{c.disponible} de {c.max}</b></span>
                  <span className="d-flex gap-2">
                    <Link className="btn btn-outline-primary btn-sm" to={`/asesores/${a.id}`}>Ver ficha</Link>
                    {user?.rol === 'estudiante' && <button className={`btn btn-sm ${c.disponible ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => abrir(a)}>Solicitar asesoría</button>}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="d-flex justify-content-between align-items-center mt-3">
        <span className="aux">Mostrando {lista.length ? (p - 1) * POR_PAG + 1 : 0}–{Math.min(p * POR_PAG, lista.length)} de {lista.length}</span>
        <Pager page={p} pages={pages} onChange={setPage} />
      </div>
      {!user && <div className="card-tfc flat p-3 small mt-3">Estás en modo lectura. <Link to="/login" className="fw-semibold">Inicia sesión</Link> como estudiante para solicitar asesoría.</div>}
      {node}
    </>
  );
}
