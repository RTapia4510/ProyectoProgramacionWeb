// Registro, inicio de sesión y recuperación de contraseña.
import { randomBytes } from 'node:crypto';
import { sequelize, Usuario, Estudiante, Asesor, Admin, Invitacion } from '../models/relaciones.js';
import usuarioRepo from '../repositories/usuario.repository.js';
import invitacionRepo from '../repositories/invitacion.repository.js';
import recuperacionRepo from '../repositories/recuperacion.repository.js';
import { verificarPassword, generarPassword } from './password.service.js';
import { vistaPropia } from './usuario.service.js';
import { actualizarYObtener, requerir } from '../utils/baseDatos.js';
import { CARRERAS, CICLOS, DEPARTAMENTOS, GRADOS, LIMITES, TITULOS } from '../config/catalogos.js';
import { conflicto, demasiadosIntentos, noAutenticado, noEncontrado, prohibido, solicitudInvalida } from '../utils/errores.js';
import { exigir, passwordValida, texto } from '../utils/validar.js';
import { hoy } from '../utils/fechas.js';


// Intentos fallidos por correo (en memoria): 5 fallos bloquean el acceso 15 minutos.
const intentos = new Map();

export async function iniciarSesion({ email, password }) {
  const correo = texto(email).toLowerCase();

  let registro = intentos.get(correo) || { n: 0, hasta: 0 };

  if (registro.hasta && registro.hasta <= Date.now()) {
    registro = { n: 0, hasta: 0 };
  }

  if (registro.hasta > Date.now()) {
    throw demasiadosIntentos(
      `Cuenta bloqueada temporalmente por ${LIMITES.bloqueoLoginMinutos} minutos. Intenta más tarde.`,
      { bloqueada: true, intentosRestantes: 0 }
    );
  }

  const u = await usuarioRepo.findByEmail(correo);

  if (!u || !(await verificarPassword(password, u.password))) {
    registro.n += 1;

    if (registro.n >= LIMITES.intentosLogin) {
      registro.hasta = Date.now() + LIMITES.bloqueoLoginMinutos * 60000;
    }

    intentos.set(correo, registro);

    throw noAutenticado('credenciales', {
      intentosRestantes: Math.max(0, LIMITES.intentosLogin - registro.n)
    });
  }

  intentos.delete(correo);

  if (u.estado === 'por_validar') {
    throw prohibido('Tu cuenta está pendiente de validación por la coordinación.');
  }

  if (u.estado === 'bloqueado') {
    throw prohibido(`Tu cuenta está bloqueada. Motivo: ${u.motivoBloqueo || 'no indicado'}.`);
  }

  return {
    user: await vistaPropia(u)
  };
}

const validarCredenciales = (f, dominio, etiquetaDominio, errores) => {
  if (!texto(f.nombres)) errores.nombres = 'Campo obligatorio';
  if (!texto(f.apellidos)) errores.apellidos = 'Campo obligatorio';
  if (!dominio.test(texto(f.email))) errores.email = `Debe terminar en ${etiquetaDominio}`;
  if (!passwordValida(f.password)) errores.password = 'Mínimo 8 caracteres, una mayúscula y un número';
};

export async function registrarEstudiante(f) {
  const errores = {};

  validarCredenciales(
    f,
    /^[^\s@]+@aloe\.ulima\.edu\.pe$/i,
    '@aloe.ulima.edu.pe',
    errores
  );
  if (!CARRERAS.includes(f.carrera)) {
    errores.carrera = 'Selecciona tu carrera';
  }
  if (!CICLOS.includes(f.ciclo)) {
    errores.ciclo = 'Selecciona tu ciclo';
  }
  if (!/^\d{8}$/.test(texto(f.codigo))) {
    errores.codigo = 'El código tiene 8 dígitos';
  }

  exigir(errores, 'No pudimos crear la cuenta: corrige los campos marcados.');

  const email = texto(f.email).toLowerCase();
  const codigo = texto(f.codigo);

  if (await usuarioRepo.findByEmail(email)) {
    errores.email = 'Este correo ya está registrado.';
  }

  if (await Estudiante.findOne({ where: { codigo } })) {
    errores.codigo = 'Este código de alumno ya está registrado.';
  }

  if (Object.keys(errores).length) {
    throw conflicto('Datos duplicados', { errors: errores });
  }

  const usuarioId = await sequelize.transaction(async (transaction) => {
    const usuario = await Usuario.create({
      rol: 'estudiante',
      estado: 'activo',
      nombres: texto(f.nombres),
      apellidos: texto(f.apellidos),
      email,
      password: await generarPassword(texto(f.password))
    }, { transaction });

    await Estudiante.create({
      idUsuario: usuario.id,
      codigo,
      carrera: f.carrera,
      ciclo: f.ciclo
    }, { transaction });

    return usuario.id;
  });

  return { usuarioId };
}

export async function registrarAsesor(f) {
  const errores = {};

  validarCredenciales(
    f,
    /^[^\s@]+@ulima\.edu\.pe$/i,
    '@ulima.edu.pe',
    errores
  );

  if (!GRADOS.includes(f.grado)) {
    errores.grado = 'Selecciona el grado';
  }

  if (!DEPARTAMENTOS.includes(f.departamento)) {
    errores.departamento = 'Selecciona el departamento';
  }

  exigir(errores, 'No pudimos crear la cuenta: corrige los campos marcados.');

  const email = texto(f.email).toLowerCase();

  if (await usuarioRepo.findByEmail(email)) {
    throw conflicto('Datos duplicados', {
      errors: { email: 'Este correo ya está registrado.' }
    });
  }

  const usuarioId = await sequelize.transaction(async (transaction) => {
    const usuario = await Usuario.create({
      rol: 'asesor',
      estado: 'por_validar',
      nombres: texto(f.nombres),
      apellidos: texto(f.apellidos),
      email,
      password: await generarPassword(texto(f.password))
    }, { transaction });

    await Asesor.create({
      idUsuario: usuario.id,
      grado: f.grado,
      titulo: TITULOS[f.grado],
      departamento: f.departamento,
      lineas: [],
      cupoMax: 0,
      solicitadoEl: hoy()
    }, { transaction });

    return usuario.id;
  });

  return { usuarioId };
}

// Recuperación: genera un token de un solo uso (60 min). Siempre responde igual para no revelar si el correo existe.
export async function solicitarRecuperacion({ email }) {
  const u = await usuarioRepo.findByEmail(texto(email));
  const respuesta = { mensaje: 'Si el correo está registrado, enviaremos un enlace para crear una nueva contraseña.' };
  if (!u || u.estado === 'bloqueado') return respuesta;
  const token = randomBytes(24).toString('hex');
  requerir(await recuperacionRepo.create({ token, usuarioId: u.id, expiraEn: new Date(Date.now() + LIMITES.recuperacionMinutos * 60000) }));
  if (process.env.NODE_ENV !== 'production') { console.log(`[recuperación] ${u.email}: token ${token}`); respuesta.tokenDemo = token; }
  return respuesta;
}

export async function restablecerPassword({ token, password }) {
  if (!passwordValida(password)) throw solicitudInvalida('La contraseña debe tener al menos 8 caracteres, una mayúscula y un número.');
  const r = await recuperacionRepo.findVigente(texto(token));
  if (!r) throw solicitudInvalida('El enlace no es válido o ya venció.');
  const hash = await generarPassword(texto(password));
  requerir(await usuarioRepo.update({ password: hash }, r.usuarioId));
  requerir(await recuperacionRepo.update({ usado: true }, r.id));
  return { mensaje: 'Contraseña actualizada.' };
}

export async function consultarInvitacion(token) {
  const i = await invitacionRepo.findPendienteByToken(token);
  if (!i) throw noEncontrado('La invitación no es válida o ya fue usada.');
  return { invitacion: { nombres: i.nombres, apellidos: i.apellidos, email: i.email, fecha: i.fecha } };
}

export async function registrarCoordinador(token, { password }) {
  const i = await invitacionRepo.findPendienteByToken(token);

  if (!i) {
    throw noEncontrado('La invitación no es válida o ya fue usada.');
  }

  if (!passwordValida(password)) {
    throw solicitudInvalida(
      'La contraseña debe tener al menos 8 caracteres, una mayúscula y un número.'
    );
  }

  if (await usuarioRepo.findByEmail(i.email)) {
    throw conflicto('Este correo ya tiene una cuenta.');
  }

  await sequelize.transaction(async (transaction) => {
    const usuario = await Usuario.create({
      rol: 'admin',
      estado: 'activo',
      nombres: i.nombres,
      apellidos: i.apellidos,
      email: i.email,
      password: await generarPassword(texto(password))
    }, { transaction });

    await Admin.create({
      idUsuario: usuario.id
    }, { transaction });

    const [actualizadas] = await Invitacion.update(
      { estado: 'aceptada' },
      {
        where: { id: i.id },
        transaction
      }
    );

    if (actualizadas !== 1) {
      throw solicitudInvalida('No se pudo completar la aceptación de la invitación.');
    }
  });

  return { email: i.email };
}
