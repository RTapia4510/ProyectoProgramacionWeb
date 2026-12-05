// HU-7 · Gestión de cuentas por la coordinación: bloqueo, validación de asesores, cupos e invitaciones.
import { randomBytes } from 'node:crypto';
import usuarioRepo from '../repositories/usuario.repository.js';
import { sequelize, Usuario, Asesor } from '../models/relaciones.js';
import invitacionRepo from '../repositories/invitacion.repository.js';
import { cupoDeAsesor } from './cupo.service.js';
import { invitacion as serializarInvitacion, usuarioCompleto } from './serializadores.service.js';
import { LIMITES } from '../config/catalogos.js';
import { conflicto, noEncontrado, solicitudInvalida } from '../utils/errores.js';
import { exigir, texto } from '../utils/validar.js';
import { hoy } from '../utils/fechas.js';
import { actualizarYObtener, requerir } from '../utils/baseDatos.js';

async function cargarUsuario(id) {
  const u = await usuarioRepo.findOne(id);
  if (!u) throw noEncontrado('No encontramos al usuario.');
  return u;
}
const cupoValido = (valor, minimo = 1) => {
  const n = Number(valor);
  if (!Number.isInteger(n) || n < minimo || n > LIMITES.cupoMaximoPermitido) throw solicitudInvalida(`El cupo debe ser un entero entre ${minimo} y ${LIMITES.cupoMaximoPermitido}.`, { errors: { cupo: `Entre ${minimo} y ${LIMITES.cupoMaximoPermitido}` } });
  return n;
};

async function cargarAsesor(idUsuario) {
  const asesor = await Asesor.findOne({
    where: { idUsuario }
  });

  if (!asesor) {
    throw noEncontrado('No encontramos el registro del asesor.');
  }

  return asesor;
}

export async function bloquearUsuario(admin, id, { motivo }) {
  const u = await cargarUsuario(id);
  if (u.id === admin.id) throw conflicto('No puedes bloquear tu propia cuenta.');
  if (u.estado === 'bloqueado') throw conflicto('El usuario ya está bloqueado.');
  if (texto(motivo).length < 30) throw solicitudInvalida('El motivo del bloqueo es obligatorio (mínimo 30 caracteres).');
  return { user: usuarioCompleto(await actualizarYObtener(usuarioRepo, id, { estado: 'bloqueado', motivoBloqueo: texto(motivo) })) };
}

export async function desbloquearUsuario(id) {
  const u = await cargarUsuario(id);
  if (u.estado !== 'bloqueado') throw conflicto('El usuario no está bloqueado.');
  return { user: usuarioCompleto(await actualizarYObtener(usuarioRepo, id, { estado: 'activo', motivoBloqueo: '' })) };
}

export async function validarAsesor(id, { cupoMax }) {
  const u = await cargarUsuario(id);

  if (u.rol !== 'asesor' || u.estado !== 'por_validar') {
    throw conflicto('Solo se pueden validar cuentas de asesor pendientes.');
  }

  const cupo = cupoValido(cupoMax);

  const resultado = await sequelize.transaction(async (transaction) => {
    const asesor = await Asesor.findOne({
      where: { idUsuario: u.id },
      transaction
    });

    if (!asesor) {
      throw noEncontrado('No encontramos el registro del asesor.');
    }

    await asesor.update(
      { cupoMax: cupo },
      { transaction }
    );

    await u.update(
      { estado: 'activo' },
      { transaction }
    );

    return asesor;
  });

  return {
    user: {
      ...usuarioCompleto(u),
      ...resultado.toJSON(),
      id: u.id
    }
  };
}

export async function rechazarAsesor(id) {
  const u = await cargarUsuario(id);
  if (u.rol !== 'asesor' || u.estado !== 'por_validar') throw conflicto('Solo se pueden rechazar cuentas de asesor pendientes.');
  requerir(await usuarioRepo.remove(id));
  return { mensaje: 'Solicitud de cuenta rechazada.' };
}

export async function actualizarCupo(id, { cupoMax }) {
  const u = await cargarUsuario(id);

  if (u.rol !== 'asesor' || u.estado !== 'activo') {
    throw conflicto('Solo se puede cambiar el cupo de un asesor activo.');
  }

  const asesor = await cargarAsesor(u.id);

  // Se incorpora el id del usuario para calcular su carga actual.
  const asesorConId = {
    ...asesor.toJSON(),
    id: u.id
  };

  const { cargo } = await cupoDeAsesor(asesorConId);

  const cupo = cupoValido(
    cupoMax,
    Math.max(1, cargo)
  );

  await asesor.update({ cupoMax: cupo });

  return {
    user: {
      ...usuarioCompleto(u),
      ...asesor.toJSON(),
      id: u.id
    }
  };
}

export async function invitarCoordinador({ nombres, apellidos, email }) {
  const e = {};
  if (!texto(nombres)) e.nombres = 'Campo obligatorio';
  if (!texto(apellidos)) e.apellidos = 'Campo obligatorio';
  if (!/^[^\s@]+@ulima\.edu\.pe$/i.test(texto(email))) e.email = 'Debe terminar en @ulima.edu.pe';
  exigir(e);
  const correo = texto(email).toLowerCase();
  if ((await usuarioRepo.findByEmail(correo)) || (await invitacionRepo.findPendienteByEmail(correo))) throw conflicto('Este correo ya está registrado o tiene una invitación pendiente.');
  const creada = requerir(await invitacionRepo.create({ token: randomBytes(24).toString('hex'), nombres: texto(nombres), apellidos: texto(apellidos), email: correo, estado: 'pendiente', fecha: hoy() }));
  return { invitacion: serializarInvitacion(creada) };
}

export async function cancelarInvitacion(id) {
  const i = await invitacionRepo.findOne(id);
  if (!i || i.estado !== 'pendiente') throw noEncontrado('No encontramos la invitación pendiente.');
  requerir(await invitacionRepo.remove(id));
  return { mensaje: 'Invitación cancelada.' };
}
