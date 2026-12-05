import { Op } from 'sequelize';
import {
  Trabajo,
  Asesor,
  Solicitud,
  Avance,
  Comentario,
  Sustentacion,
  SustentacionJurado,
} from '../models/relaciones.js';

const hoyLima = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

// HU-3: Solicitudes y término de asesoría
export const crearSolicitud = async (req, res) => {
  try {
    const { trabajoId, asesorId, mensaje } = req.body || {};
    const trabajo = await Trabajo.findByPk(trabajoId);
    if (!trabajo) return res.status(404).json({ error: 'Trabajo no encontrado' });
    if (trabajo.asesorId) return res.status(400).json({ error: 'Tu trabajo ya tiene asesor asignado.' });

    const activa = await Solicitud.findOne({ where: { trabajoId, estado: 'pendiente' } });
    if (activa) return res.status(400).json({ error: 'Ya existe una solicitud activa para este trabajo.' });

    const asesor = await Asesor.findByPk(asesorId);
    if (!asesor) return res.status(404).json({ error: 'Asesor no encontrado' });
    if (!asesor.lineas.includes(trabajo.linea)) {
      return res.status(400).json({ error: 'El asesor solo recibe solicitudes de sus líneas declaradas.' });
    }

    const activos = await Trabajo.count({
      where: { asesorId, estado: { [Op.in]: ['propuesta', 'en_desarrollo'] } },
    });
    if (asesor.cupoMax - (asesor.ocupadosBase + activos) <= 0) {
      return res.status(400).json({ error: 'El asesor no tiene cupo disponible.' });
    }

    const solicitud = await Solicitud.create({
      trabajoId,
      asesorId,
      mensaje: mensaje.trim(),
      estado: 'pendiente',
      fecha: hoyLima(),
      fechaResolucion: null,
      motivo: '',
    });

    return res.status(201).json(solicitud);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo enviar la solicitud' });
  }
};

export const retirarSolicitud = async (req, res) => {
  try {
    const s = await Solicitud.findByPk(req.params.id);
    if (!s) return res.status(404).json({ error: 'Solicitud no encontrada' });
    await s.update({ estado: 'retirada', fechaResolucion: hoyLima() });
    return res.json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo retirar la solicitud' });
  }
};

export const resolverSolicitud = async (req, res) => {
  try {
    const { aceptar, motivo = '' } = req.body || {};
    const hoy = hoyLima();

    const resultado = await Solicitud.sequelize.transaction(async (transaction) => {
      const s = await Solicitud.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!s) return { status: 404, error: 'Solicitud no encontrada' };

      if (!aceptar) {
        await s.update({ estado: 'rechazada', fechaResolucion: hoy, motivo }, { transaction });
        return { ok: true };
      }

      const asesor = await Asesor.findByPk(s.asesorId, { transaction, lock: transaction.LOCK.UPDATE });
      const activos = await Trabajo.count({
        where: { asesorId: s.asesorId, estado: { [Op.in]: ['propuesta', 'en_desarrollo'] } },
        transaction,
      });

      if (asesor.cupoMax - (asesor.ocupadosBase + activos) <= 0) {
        return {
          status: 400,
          error: 'Ya no tienes cupo disponible. Termina una asesoría vigente o pide ampliar tu cupo máximo.',
        };
      }

      await s.update({ estado: 'aceptada', fechaResolucion: hoy }, { transaction });
      await Solicitud.update(
        { estado: 'retirada', fechaResolucion: hoy },
        { where: { trabajoId: s.trabajoId, estado: 'pendiente', id: { [Op.ne]: s.id } }, transaction }
      );
      await Trabajo.update(
        { asesorId: s.asesorId, estado: 'en_desarrollo' },
        { where: { id: s.trabajoId }, transaction }
      );

      return { ok: true, trabajoId: s.trabajoId };
    });

    if (resultado.error) return res.status(resultado.status).json({ error: resultado.error });
    return res.json(resultado);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo resolver la solicitud' });
  }
};

export const terminarAsesoria = async (req, res) => {
  try {
    const { motivo } = req.body || {};
    const t = await Trabajo.findByPk(req.params.id);
    if (!t) return res.status(404).json({ error: 'Trabajo no encontrado' });

    const historial = Array.isArray(t.historialAsesoria) ? [...t.historialAsesoria] : [];
    historial.push({ asesorId: t.asesorId, motivo, fecha: hoyLima() });

    await t.update({ asesorId: null, historialAsesoria: historial });
    return res.json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo terminar la asesoría' });
  }
};

// HU-5: Revisión de avances y comentarios
export const revisarAvance = async (req, res) => {
  try {
    const { decision, comentario = '', autorId } = req.body || {};
    if (decision === 'observado' && comentario.trim().length < 30) {
      return res.status(400).json({ error: 'Para observar un avance debes indicar qué corregir (mínimo 30 caracteres).' });
    }

    const avance = await Avance.findByPk(req.params.id);
    if (!avance) return res.status(404).json({ error: 'Avance no encontrado' });

    const hoy = hoyLima();
    await avance.update({ estado: decision, fechaRevision: hoy });

    if (comentario.trim() && autorId) {
      await Comentario.create({
        avanceId: avance.id,
        autorId,
        rol: 'asesor',
        texto: comentario.trim(),
        fecha: hoy,
      });
    }

    return res.json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo revisar el avance' });
  }
};

export const agregarComentario = async (req, res) => {
  try {
    const { autorId, rol, texto } = req.body || {};
    const c = await Comentario.create({
      avanceId: req.params.id,
      autorId,
      rol,
      texto: texto.trim(),
      fecha: hoyLima(),
    });
    return res.status(201).json(c);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo publicar el comentario' });
  }
};

// HU-6: Sustentaciones, jurado y acta
export const programarSustentacion = async (req, res) => {
  try {
    const { trabajoId, fecha, hora, sala, modalidad } = req.body || {};
    const t = await Trabajo.findByPk(trabajoId);
    if (!t || t.estado !== 'concluido') {
      return res.status(400).json({ error: 'Solo los trabajos en estado Concluido pueden programarse.' });
    }

    const existe = await Sustentacion.findOne({ where: { trabajoId } });
    if (existe) return res.status(400).json({ error: 'Este trabajo ya tiene una sustentación.' });

    const ocupada = await Sustentacion.findOne({ where: { fecha, hora, sala } });
    if (ocupada) return res.status(400).json({ error: 'La sala ya está ocupada en ese horario.' });

    const sust = await Sustentacion.create({
      trabajoId,
      fecha,
      hora,
      sala,
      modalidad,
      estado: 'programada',
      programadaEl: hoyLima(),
      acta: null,
    });

    return res.status(201).json({ ok: true, sust });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo programar la sustentación' });
  }
};

export const reprogramarSustentacion = async (req, res) => {
  try {
    const { fecha, hora, sala, modalidad } = req.body || {};
    const s = await Sustentacion.findByPk(req.params.id);
    if (!s) return res.status(404).json({ error: 'Sustentación no encontrada' });

    const ocupada = await Sustentacion.findOne({
      where: { fecha, hora, sala, id: { [Op.ne]: s.id } },
    });
    if (ocupada) return res.status(400).json({ error: 'La sala ya está ocupada en ese horario.' });

    await s.update({ fecha, hora, sala, modalidad, estado: 'reprogramada' });
    return res.json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo reprogramar la sustentación' });
  }
};

export const asignarJurado = async (req, res) => {
  try {
    const { jurado = [], presidenteId } = req.body || {};
    const s = await Sustentacion.findByPk(req.params.id);
    if (!s) return res.status(404).json({ error: 'Sustentación no encontrada' });

    const t = await Trabajo.findByPk(s.trabajoId);
    if (jurado.length !== 3) return res.status(400).json({ error: 'El jurado se compone de 3 miembros.' });
    if (jurado.map(String).includes(String(t.asesorId))) {
      return res.status(400).json({ error: 'El asesor del trabajo no puede integrar el jurado.' });
    }
    if (!presidenteId || !jurado.map(String).includes(String(presidenteId))) {
      return res.status(400).json({ error: 'Designa al presidente del jurado.' });
    }

    const perfiles = await Asesor.findAll({ where: { idUsuario: { [Op.in]: jurado } } });
    if (!perfiles.some((m) => m.grado === 'Doctor')) {
      return res.status(400).json({ error: 'Al menos un miembro debe tener grado de doctor.' });
    }
    if (!perfiles.some((m) => m.departamento === t.carrera)) {
      return res.status(400).json({ error: 'Al menos un miembro debe pertenecer al departamento del trabajo.' });
    }

    await Sustentacion.sequelize.transaction(async (transaction) => {
      await SustentacionJurado.destroy({ where: { sustentacionId: s.id }, transaction });
      await SustentacionJurado.bulkCreate(
        jurado.map((usuarioId) => ({ sustentacionId: s.id, usuarioId })),
        { transaction }
      );
      await s.update({ presidenteId }, { transaction });
    });

    return res.json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo conformar el jurado' });
  }
};

export const registrarActa = async (req, res) => {
  try {
    const { acta, borrador } = req.body || {};
    const s = await Sustentacion.findByPk(req.params.id);
    if (!s) return res.status(404).json({ error: 'Sustentación no encontrada' });

    if (borrador) {
      await s.update({ actaBorrador: acta });
      return res.json({ ok: true });
    }

    const cantJurado = await SustentacionJurado.count({ where: { sustentacionId: s.id } });
    if (cantJurado !== 3) return res.status(400).json({ error: 'Conforma el jurado antes de registrar el acta.' });

    await s.update({
      acta,
      actaBorrador: null,
      estado: acta?.resultado === 'Desaprobado' ? 'desaprobada' : 'realizada',
    });

    return res.json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo registrar el acta' });
  }
};