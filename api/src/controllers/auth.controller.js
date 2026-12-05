import bcrypt from 'bcryptjs';
import {
  Usuario,
  Estudiante,
  Asesor,
  Admin,
} from '../models/relaciones.js';

const TITULOS = { Ingeniero: 'Ing.', Magíster: 'Mg.', Doctor: 'Dr.' };

export const login = async (req, res) => {
  try {
    const { email = '', password = '' } = req.body || {};
    const u = await Usuario.findOne({
      where: { email: email.trim().toLowerCase() },
      include: [
        { model: Estudiante, as: 'estudiante' },
        { model: Asesor, as: 'asesor' },
        { model: Admin, as: 'admin' },
      ],
    });

    if (!u) return res.status(401).json({ error: 'credenciales' });

    const valido = u.password.startsWith('$2')
      ? await bcrypt.compare(password, u.password)
      : u.password === password;

    if (!valido) return res.status(401).json({ error: 'credenciales' });
    if (u.estado === 'por_validar') {
      return res.status(403).json({ error: 'Tu cuenta está pendiente de validación por la coordinación.' });
    }
    if (u.estado === 'bloqueado') {
      return res.status(403).json({
        error: `Tu cuenta está bloqueada. Motivo: ${u.motivoBloqueo || 'no indicado'}.`,
      });
    }

    return res.json({
      ok: true,
      user: {
        id: u.id,
        rol: u.rol,
        nombres: u.nombres,
        apellidos: u.apellidos,
        email: u.email,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Error al iniciar sesión' });
  }
};

export const registrarEstudiante = async (req, res) => {
  try {
    const { nombres, apellidos, email, password, codigo, carrera, ciclo } = req.body || {};
    const errors = {};
    const existeEmail = await Usuario.findOne({ where: { email: email.trim().toLowerCase() } });
    if (existeEmail) errors.email = 'Este correo ya está registrado.';
    const existeCod = await Estudiante.findOne({ where: { codigo: codigo.trim() } });
    if (existeCod) errors.codigo = 'Este código de alumno ya está registrado.';
    if (Object.keys(errors).length) {
      return res.status(400).json({ error: 'Datos duplicados', errors });
    }

    const hash = await bcrypt.hash(password, 10);
    const creado = await Usuario.sequelize.transaction(async (transaction) => {
      const u = await Usuario.create(
        {
          rol: 'estudiante',
          estado: 'activo',
          nombres: nombres.trim(),
          apellidos: apellidos.trim(),
          email: email.trim().toLowerCase(),
          password: hash,
        },
        { transaction }
      );
      await Estudiante.create(
        { idUsuario: u.id, codigo: codigo.trim(), carrera, ciclo },
        { transaction }
      );
      return u;
    });

    return res.status(201).json({ ok: true, id: creado.id });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo registrar el estudiante' });
  }
};

export const registrarAsesor = async (req, res) => {
  try {
    const { nombres, apellidos, email, password, grado, departamento } = req.body || {};
    const existeEmail = await Usuario.findOne({ where: { email: email.trim().toLowerCase() } });
    if (existeEmail) {
      return res.status(400).json({ error: 'Datos duplicados', errors: { email: 'Este correo ya está registrado.' } });
    }

    const hash = await bcrypt.hash(password, 10);
    const hoy = new Date().toISOString().slice(0, 10);

    const creado = await Usuario.sequelize.transaction(async (transaction) => {
      const u = await Usuario.create(
        {
          rol: 'asesor',
          estado: 'por_validar',
          nombres: nombres.trim(),
          apellidos: apellidos.trim(),
          email: email.trim().toLowerCase(),
          password: hash,
        },
        { transaction }
      );
      await Asesor.create(
        {
          idUsuario: u.id,
          titulo: TITULOS[grado] || '',
          grado,
          departamento,
          solicitadoEl: hoy,
        },
        { transaction }
      );
      return u;
    });

    return res.status(201).json({ ok: true, id: creado.id });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo registrar el asesor' });
  }
};

export const registrarCoordinador = async (req, res) => {
  try {
    const { nombres, apellidos, email, password = 'Invitado1' } = req.body || {};
    const existe = await Usuario.findOne({ where: { email: email.trim().toLowerCase() } });
    if (existe) return res.status(400).json({ error: 'Este correo ya está registrado.' });

    const hash = await bcrypt.hash(password, 10);
    const creado = await Usuario.sequelize.transaction(async (transaction) => {
      const u = await Usuario.create(
        {
          rol: 'admin',
          estado: 'activo',
          nombres: nombres.trim(),
          apellidos: apellidos.trim(),
          email: email.trim().toLowerCase(),
          password: hash,
        },
        { transaction }
      );
      await Admin.create({ idUsuario: u.id }, { transaction });
      return u;
    });

    return res.status(201).json({ ok: true, id: creado.id });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo registrar el coordinador' });
  }
};

export const actualizarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const datos = req.body || {};
    const u = await Usuario.findByPk(id);
    if (!u) return res.status(404).json({ error: 'Usuario no encontrado' });

    await u.update({
      ...(datos.nombres !== undefined ? { nombres: datos.nombres } : {}),
      ...(datos.apellidos !== undefined ? { apellidos: datos.apellidos } : {}),
      ...(datos.estado !== undefined ? { estado: datos.estado } : {}),
      ...(datos.motivoBloqueo !== undefined ? { motivoBloqueo: datos.motivoBloqueo } : {}),
    });

    if (u.rol === 'estudiante') {
      const est = await Estudiante.findByPk(id);
      if (est) {
        await est.update({
          ...(datos.carrera !== undefined ? { carrera: datos.carrera } : {}),
          ...(datos.ciclo !== undefined ? { ciclo: datos.ciclo } : {}),
        });
      }
    } else if (u.rol === 'asesor') {
      const ase = await Asesor.findByPk(id);
      if (ase) {
        await ase.update({
          ...(datos.titulo !== undefined ? { titulo: datos.titulo } : {}),
          ...(datos.grado !== undefined ? { grado: datos.grado } : {}),
          ...(datos.departamento !== undefined ? { departamento: datos.departamento } : {}),
          ...(datos.lineas !== undefined ? { lineas: datos.lineas } : {}),
          ...(datos.experiencia !== undefined ? { experiencia: datos.experiencia } : {}),
          ...(datos.cupoMax !== undefined ? { cupoMax: datos.cupoMax } : {}),
        });
      }
    }

    return res.json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo actualizar el usuario' });
  }
};

export const eliminarUsuario = async (req, res) => {
  try {
    await Usuario.destroy({ where: { id: req.params.id } });
    return res.json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo eliminar el usuario' });
  }
};

export const cambiarPassword = async (req, res) => {
  try {
    const { actual, nueva } = req.body || {};
    const u = await Usuario.findByPk(req.params.id);
    if (!u) return res.status(404).json({ error: 'Usuario no encontrado' });

    const valido = u.password.startsWith('$2')
      ? await bcrypt.compare(actual, u.password)
      : u.password === actual;

    if (!valido) return res.status(400).json({ error: 'La contraseña actual es incorrecta.' });

    const hash = await bcrypt.hash(nueva, 10);
    await u.update({ password: hash });
    return res.json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo cambiar la contraseña' });
  }
};

export const recuperarPassword = async (req, res) => {
  try {
    const { email = '', nueva = '' } = req.body || {};
    const u = await Usuario.findOne({ where: { email: email.trim().toLowerCase() } });
    if (u && nueva) {
      const hash = await bcrypt.hash(nueva, 10);
      await u.update({ password: hash });
    }
    return res.json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'No se pudo restablecer la contraseña' });
  }
};