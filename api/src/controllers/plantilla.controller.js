// HU04 - Aplicación de plantilla de entregables
import { Entregable, Trabajo } from '../models/relaciones.js';

const PLANTILLA = [
  {
    nombre: 'Plan de investigación',
    peso: 15,
    descripcion: 'Alcance, justificación y cronograma del trabajo.',
    fechaLimite: '2026-09-18'
  },
  {
    nombre: 'Marco teórico',
    peso: 20,
    descripcion: 'Revisión de literatura y fundamentos conceptuales.',
    fechaLimite: '2026-10-02'
  },
  {
    nombre: 'Diseño metodológico',
    peso: 20,
    descripcion: 'Método, muestra, técnicas e instrumentos.',
    fechaLimite: '2026-10-23'
  },
  {
    nombre: 'Resultados preliminares',
    peso: 20,
    descripcion: 'Primeros resultados y análisis.',
    fechaLimite: '2026-11-13'
  },
  {
    nombre: 'Informe final',
    peso: 25,
    descripcion: 'Documento completo del trabajo de fin de carrera.',
    fechaLimite: '2026-11-27'
  }
];

export const aplicarPlantilla = async (req, res) => {
  try {
    const { trabajoId } = req.params;

    const resultado = await Trabajo.sequelize.transaction(
      async (transaction) => {

        const trabajo = await Trabajo.findByPk(trabajoId, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        if (!trabajo) {
          return {
            status: 404,
            error: 'Trabajo no encontrado'
          };
        }

        const existentes = await Entregable.count({
          where: { trabajoId },
          transaction
        });

        if (existentes > 0) {
          return {
            status: 400,
            error: 'El trabajo ya tiene entregables registrados'
          };
        }

        const datos = PLANTILLA.map((p, i) => ({
          ...p,
          trabajoId,
          orden: i + 1,
          obligatorio: true
        }));

        const entregables = await Entregable.bulkCreate(
          datos,
          { transaction, validate: true }
        );

        return {
          status: 201,
          entregables
        };
      }
    );

    if (resultado.error) {
      return res.status(resultado.status).json({
        error: resultado.error
      });
    }

    return res.status(201).json({
      ok: true,
      mensaje: 'Plantilla aplicada correctamente',
      entregables: resultado.entregables
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: 'No se pudo aplicar la plantilla'
    });
  }
};
