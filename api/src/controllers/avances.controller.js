// HU04 - Controlador de registro de avances
import { Entregable, Avance } from '../models/relaciones.js';

export const registrarAvance = async (req, res) => {
  try {
    const { entregableId } = req.params;
    const { enlace, descripcion } = req.body;

    if (typeof enlace !== 'string') {
      return res.status(400).json({
        error: 'El enlace es obligatorio'
      });
    }

    try {
      const url = new URL(enlace.trim());
      if (url.protocol !== 'https:') throw new Error();
    } catch {
      return res.status(400).json({
        error: 'Ingresa un enlace HTTPS válido'
      });
    }

    if (
      typeof descripcion !== 'string' ||
      descripcion.trim().length < 20 ||
      descripcion.trim().length > 600
    ) {
      return res.status(400).json({
        error: 'La descripción debe tener entre 20 y 600 caracteres'
      });
    }

    const resultado = await Entregable.sequelize.transaction(
      async (transaction) => {
        const entregable = await Entregable.findByPk(
          entregableId,
          { transaction, lock: transaction.LOCK.UPDATE }
        );

        if (!entregable) {
          return {
            status: 404,
            error: 'Entregable no encontrado'
          };
        }

        const ultimo = await Avance.findOne({
          where: { entregableId },
          order: [['version', 'DESC']],
          transaction
        });

        if (ultimo && ultimo.estado !== 'observado') {
          return {
            status: 400,
            error: 'El entregable no admite nuevos avances'
          };
        }

                // Validar el bloqueo del último entregable
        const todos = await Entregable.findAll({
          where: { trabajoId: entregable.trabajoId },
          include: [{
            model: Avance,
            as: 'avances'
          }],
          transaction
        });

        const esUltimo = entregable.orden === Math.max(
          ...todos.map(e => e.orden)
        );

        const bloqueado =
          esUltimo &&
          todos.length > 1 &&
          !ultimo &&
          todos.some(e =>
            e.id !== entregable.id &&
            e.obligatorio &&
            !e.avances.some(a => a.estado === 'aprobado')
          );

        if (bloqueado) {
          return {
            status: 400,
            error: 'Primero deben aprobarse los demás entregables obligatorios'
          };
        }

        const fechaEntrega = new Intl.DateTimeFormat(
          'en-CA',
          {
            timeZone: 'America/Lima',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          }
        ).format(new Date());

        const avance = await Avance.create({
          entregableId,
          version: ultimo ? ultimo.version + 1 : 1,
          enlace: enlace.trim(),
          descripcion: descripcion.trim(),
          fechaEntrega,
          estado: 'entregado',
          retraso: fechaEntrega > entregable.fechaLimite,
          fechaRevision: null
        }, { transaction });

        return { status: 201, avance };
      }
    );

    if (resultado.error) {
      return res.status(resultado.status).json({
        error: resultado.error
      });
    }

    return res.status(201).json(resultado.avance);

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: 'No se pudo registrar el avance'
    });
  }
};
