// HU-4 · Registro de avances y ampliación de plazo.
import { useState, useRef } from 'react';
import { useApp } from '../context/AppContext.jsx';
import * as D from '../services/domain.jsx';
import { fmt } from '../services/dates.jsx';
import { Field, Modal, inv } from './ui.jsx';

export function AvanceModal({ e, onClose }) {
  const { db, addAvance, notify } = useApp();

  const info = D.infoEntregable(
    db,
    e,
    D.entregablesDe(db, e.trabajoId)
  );

  const tarde = D.HOY > e.fechaLimite;
  const dias = Math.abs(D.diffDays(e.fechaLimite, D.HOY));

  const [enlace, setEnlace] = useState('');
  const [desc, setDesc] = useState('');
  const [err, setErr] = useState({});
  const [enviando, setEnviando] = useState(false);
  const bloqueo = useRef(false);

  const enviar = async () => {
    if (bloqueo.current) return;

    const er = {};

    if (!D.urlValida(enlace.trim())) {
      er.enlace = 'Ingresa un enlace válido que empiece con https://';
    }

    if (desc.trim().length < 20 || desc.trim().length > 600) {
      er.desc = 'La descripción debe tener entre 20 y 600 caracteres';
    }

    setErr(er);

    if (Object.keys(er).length) return;

    if (!info.puedeRegistrar) {
      return notify(
        'danger',
        'Registro no permitido',
        'Este entregable no admite nuevos avances.'
      );
    }

    bloqueo.current = true;
    setEnviando(true);

    try {
      const r = await addAvance(e.id, {
        enlace: enlace.trim(),
        descripcion: desc.trim()
      });

      if (!r.ok) {
        return notify(
          'danger',
          'No se pudo registrar el avance',
          r.error
        );
      }

      const version = r.data?.version ?? info.versiones + 1;
      const retraso = r.data?.retraso ?? tarde;

      notify(
        retraso ? 'warning' : 'success',
        retraso
          ? 'Avance registrado con retraso'
          : 'Avance registrado',
        `${e.nombre} · versión ${version}.`
      );

      onClose();

    } catch {
      notify(
        'danger',
        'Error',
        'No se pudo registrar el avance.'
      );
    } finally {
      bloqueo.current = false;
      setEnviando(false);
    }
  };

  return (
    <Modal
      title="Registrar avance"
      onClose={() => {
        if (!bloqueo.current) onClose();
      }}
      footer={
        <>
          <button
            className="btn btn-link"
            disabled={enviando}
            onClick={onClose}
          >
            Cancelar
          </button>

          <button
            className={`btn ${tarde ? 'btn-warn' : 'btn-primary'}`}
            disabled={enviando || !info.puedeRegistrar}
            onClick={enviar}
          >
            {enviando
              ? 'Registrando...'
              : tarde
              ? 'Registrar con retraso'
              : 'Registrar avance'}
          </button>
        </>
      }
    >
      <div className="aux mb-2">
        {e.orden}. {e.nombre} · versión {info.versiones + 1}
      </div>

      <div
        className={`card-tfc ${
          tarde ? 'warn text-warn2' : 'soft'
        } p-2 small mb-3`}
      >
        {tarde
          ? `Entrega con retraso: la fecha límite fue el ${fmt(e.fechaLimite)}, hace ${dias} días.`
          : `Entrega a tiempo · la fecha límite es el ${fmt(e.fechaLimite)} y faltan ${dias} días.`}
      </div>

      <Field
        label="Enlace al documento"
        error={err.enlace}
        hint="Debe tener permiso de lectura para tu asesor"
        className="mb-3"
      >
        <input
          className={`form-control${inv(err.enlace)}`}
          value={enlace}
          disabled={enviando}
          onChange={(x) => setEnlace(x.target.value)}
          placeholder="https://drive.google.com/…"
        />
      </Field>

      <Field
        label="Descripción de lo entregado"
        error={err.desc}
        hint={`Indica qué cambió respecto de la versión anterior · ${desc.trim().length} / 600`}
        className="mb-3"
      >
        <textarea
          className={`form-control${inv(err.desc)}`}
          rows={4}
          maxLength={600}
          value={desc}
          disabled={enviando}
          onChange={(x) => setDesc(x.target.value)}
        />
      </Field>

      <div className="card-tfc flat p-2 px-3 d-flex justify-content-between small">
        <span>
          <span className="eyebrow d-block">Versión</span>
          <b className="fs-5">{info.versiones + 1}</b>
        </span>

        <span className="text-muted2 text-end">
          Calculada automáticamente
          {info.versiones === 0 ? (
            <>
              <br />
              Primer avance de este entregable
            </>
          ) : null}
        </span>
      </div>
    </Modal>
  );
}

export function AmpliacionModal({ e, onClose }) {
  return (
    <Modal
      title="Solicitar ampliación"
      onClose={onClose}
      footer={
        <button
          className="btn btn-primary"
          onClick={onClose}
        >
          Cerrar
        </button>
      }
    >
      <p className="text-muted2">
        {e.orden}. {e.nombre} · fecha límite {fmt(e.fechaLimite)}
      </p>

      <div className="card-tfc warn p-3">
        La solicitud de ampliación de plazo todavía
        no está disponible.
      </div>
    </Modal>
  );
}
