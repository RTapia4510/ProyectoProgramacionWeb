// HU04 - Controlador del plan de entregables
import { Entregable, Avance, Trabajo } from '../models/relaciones.js';

// Consultar entregables de un trabajo
export const listarEntregables = async (req, res) => {
  try {
    const entregables = await Entregable.findAll({
      where: { trabajoId: req.params.trabajoId },
      include: [{ model: Avance, as: 'avances' }],
      order: [['fechaLimite', 'ASC'], ['orden', 'ASC']]
    });

    return res.json(entregables);

  } catch (error) {
    return res.status(500).json({
      error: 'No se pudieron consultar los entregables'
    });
  }
};

// Validar datos del entregable
const validarDatos = (datos = {}) => {
  const {
    nombre,
    descripcion,
    fechaLimite,
    peso,
    obligatorio
  } = datos;

  if (typeof nombre !== 'string' || nombre.trim().length < 3)
    return 'Nombre inválido';

  if (nombre.trim().length > 255)
    return 'El nombre es demasiado largo';

  if (typeof descripcion !== 'string' || descripcion.trim().length < 10)
    return 'Descripción inválida';

  if (
    typeof fechaLimite !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(fechaLimite)
  )
    return 'Fecha límite inválida';

  const fecha = new Date(`${fechaLimite}T00:00:00Z`);

  if (
    Number.isNaN(fecha.getTime()) ||
    fecha.toISOString().slice(0, 10) !== fechaLimite
  )
    return 'Fecha límite inválida';

  if (fechaLimite < '2026-08-10' || fechaLimite > '2026-12-19')
    return 'La fecha debe pertenecer al semestre 2026-2';

  if (!Number.isInteger(peso) || peso < 5 || peso > 40)
    return 'El peso debe estar entre 5 y 40';

  if (typeof obligatorio !== 'boolean')
    return 'Debe indicar si el entregable es obligatorio';

  return null;
};

// Crear entregable
export const crearEntregable = async (req, res) => {
  try {
    const trabajoId = req.params.trabajoId;
    const datos = req.body || {};

    const error = validarDatos(datos);

    if (error)
      return res.status(400).json({ error });

    const resultado = await Trabajo.sequelize.transaction(
      async (transaction) => {

        const trabajo = await Trabajo.findByPk(trabajoId, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });

        if (!trabajo)
          return {
            status: 404,
            error: 'Trabajo no encontrado'
          };

        const suma = Number(await Entregable.sum('peso', {
          where: { trabajoId },
          transaction
        })) || 0;

        if (suma + datos.peso > 100)
          return {
            status: 400,
            error: 'La suma de pesos supera 100'
          };

        const ultimoOrden = Number(await Entregable.max('orden', {
          where: { trabajoId },
          transaction
        })) || 0;

        const entregable = await Entregable.create({
          trabajoId,
          orden: ultimoOrden + 1,
          nombre: datos.nombre.trim(),
          descripcion: datos.descripcion.trim(),
          fechaLimite: datos.fechaLimite,
          peso: datos.peso,
          obligatorio: datos.obligatorio
        }, { transaction });

        return { entregable };
      }
    );

    if (resultado.error)
      return res.status(resultado.status).json({
        error: resultado.error
      });

    return res.status(201).json(resultado.entregable);

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: 'No se pudo crear el entregable'
    });
  }
};

// Actualizar entregable
export const actualizarEntregable = async (req, res) => {
  try {
    const datos = req.body || {};
    const error = validarDatos(datos);

    if (error)
      return res.status(400).json({ error });

    const resultado = await Trabajo.sequelize.transaction(
      async (transaction) => {

        const original = await Entregable.findByPk(
          req.params.id,
          { transaction }
        );

        if (!original)
          return {
            status: 404,
            error: 'Entregable no encontrado'
          };

        const trabajo = await Trabajo.findByPk(
          original.trabajoId,
          {
            transaction,
            lock: transaction.LOCK.UPDATE
          }
        );

        if (!trabajo)
          return {
            status: 404,
            error: 'Trabajo no encontrado'
          };

        const entregable = await Entregable.findByPk(
          req.params.id,
          {
            transaction,
            lock: transaction.LOCK.UPDATE
          }
        );

        if (!entregable)
          return {
            status: 404,
            error: 'Entregable no encontrado'
          };

        const aprobado = await Avance.findOne({
          where: {
            entregableId: entregable.id,
            estado: 'aprobado'
          },
          transaction
        });

        if (aprobado)
          return {
            status: 400,
            error: 'No se puede editar un entregable aprobado'
          };

        const suma = Number(await Entregable.sum('peso', {
          where: { trabajoId: entregable.trabajoId },
          transaction
        })) || 0;

        if (suma - entregable.peso + datos.peso > 100)
          return {
            status: 400,
            error: 'La suma de pesos supera 100'
          };

        await entregable.update({
          nombre: datos.nombre.trim(),
          descripcion: datos.descripcion.trim(),
          fechaLimite: datos.fechaLimite,
          peso: datos.peso,
          obligatorio: datos.obligatorio
        }, { transaction });

        return { entregable };
      }
    );

    if (resultado.error)
      return res.status(resultado.status).json({
        error: resultado.error
      });

    return res.json(resultado.entregable);

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: 'No se pudo actualizar el entregable'
    });
  }
};

// Eliminar entregable
export const eliminarEntregable = async (req, res) => {
  try {
    const resultado = await Trabajo.sequelize.transaction(
      async (transaction) => {

        const original = await Entregable.findByPk(
          req.params.id,
          { transaction }
        );

        if (!original)
          return {
            status: 404,
            error: 'Entregable no encontrado'
          };

        const trabajo = await Trabajo.findByPk(
          original.trabajoId,
          {
            transaction,
            lock: transaction.LOCK.UPDATE
          }
        );

        if (!trabajo)
          return {
            status: 404,
            error: 'Trabajo no encontrado'
          };

        const entregable = await Entregable.findByPk(
          req.params.id,
          {
            transaction,
            lock: transaction.LOCK.UPDATE
          }
        );

        if (!entregable)
          return {
            status: 404,
            error: 'Entregable no encontrado'
          };

        const avances = await Avance.count({
          where: { entregableId: entregable.id },
          transaction
        });

        if (avances > 0)
          return {
            status: 400,
            error: 'No se puede eliminar un entregable con avances'
          };

        await entregable.destroy({ transaction });

        return { ok: true };
      }
    );

    if (resultado.error)
      return res.status(resultado.status).json({
        error: resultado.error
      });

    return res.json({
      ok: true,
      mensaje: 'Entregable eliminado'
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: 'No se pudo eliminar el entregable'
    });
  }
};
