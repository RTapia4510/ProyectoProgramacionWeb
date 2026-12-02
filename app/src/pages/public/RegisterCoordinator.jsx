// HU-1 · Registro del coordinador por invitación (el enlace lo genera el administrador).
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppProviders.jsx';
import { pwdChecks } from '../../services/domain.jsx';
import { fmt } from '../../services/dates.jsx';
import { EmptyState, Field, PwdChecks, inv } from '../../components/ui.jsx';

export default function RegisterCoordinator() {
  const { fetchInvitation, acceptInvitation, notify } = useApp();
  const { token } = useParams();
  const nav = useNavigate();
  const [i, setI] = useState(undefined); // undefined = cargando, null = inválida
  const [pw, setPw] = useState({ n: '', c: '' });
  const [acepta, setAcepta] = useState(false);
  const [err, setErr] = useState({});

  useEffect(() => {
    let vigente = true;
    (async () => { const r = await fetchInvitation(token); if (vigente) setI(r.ok ? r.invitacion : null); })();
    return () => { vigente = false; };
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  if (i === undefined) return <div className="text-center text-muted2 py-5">Verificando la invitación…</div>;
  if (i === null) return <div className="card-tfc mx-auto" style={{ maxWidth: 560, marginTop: '3rem' }}><EmptyState icon="✉" title="Invitación no válida" text="El enlace no existe, venció o ya fue utilizado. Pide a la coordinación que te envíe una nueva invitación." action={<Link to="/" className="btn btn-primary">Ir al inicio</Link>} /></div>;

  const enviar = async (e) => {
    e.preventDefault();
    const er = {};
    if (pwdChecks(pw.n).some((c) => !c.ok)) er.n = 'La contraseña no cumple los requisitos';
    if (pw.c !== pw.n) er.c = 'Las contraseñas no coinciden';
    if (!acepta) er.a = 'Debes aceptar el reglamento';
    setErr(er);
    if (Object.keys(er).length) return;
    const r = await acceptInvitation(token, pw.n);
    if (!r.ok) { notify('danger', 'No se pudo completar el registro', r.error); return; }
    notify('success', 'Cuenta de coordinación creada', 'Ya puedes iniciar sesión.');
    nav('/login');
  };

  return (
    <div className="row justify-content-center"><div className="col-lg-6 col-xl-5">
      <div className="eyebrow accent mb-2">Invitación de la coordinación TFC</div>
      <h1 className="mb-2">Crear cuenta de coordinador</h1>
      <p className="text-muted2">Fuiste invitado el {fmt(i.fecha)}. Completa tu contraseña para activar tu cuenta.</p>
      <form className="card-tfc pad" onSubmit={enviar} noValidate>
        <div className="row g-3 mb-3">
          <Field className="col-md-6" label="Nombres"><input className="form-control" value={i.nombres} readOnly /></Field>
          <Field className="col-md-6" label="Apellidos"><input className="form-control" value={i.apellidos} readOnly /></Field>
          <Field className="col-12" label="Correo institucional" hint="Definido en la invitación; no editable"><input className="form-control" value={i.email} readOnly /></Field>
          <Field className="col-md-6" label="Contraseña" error={err.n}><input type="password" className={`form-control${inv(err.n)}`} value={pw.n} onChange={(e) => setPw({ ...pw, n: e.target.value })} autoComplete="new-password" /></Field>
          <Field className="col-md-6" label="Confirmar contraseña" error={err.c}><input type="password" className={`form-control${inv(err.c)}`} value={pw.c} onChange={(e) => setPw({ ...pw, c: e.target.value })} autoComplete="new-password" /></Field>
        </div>
        <div className="mb-3"><PwdChecks checks={pwdChecks(pw.n)} /></div>
        <div className="form-check mb-3"><input className={`form-check-input${inv(err.a)}`} type="checkbox" id="acc" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} /><label className="form-check-label" htmlFor="acc">Acepto el reglamento de trabajos de fin de carrera y el tratamiento de mis datos</label>{err.a && <span className="field-error">{err.a}</span>}</div>
        <button className="btn btn-primary w-100 py-2">Activar mi cuenta</button>
      </form>
    </div></div>
  );
}
