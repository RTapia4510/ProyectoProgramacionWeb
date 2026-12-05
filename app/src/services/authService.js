import { TITULOS } from '../data/seed.js';
import { HOY } from './dates.js';
import * as D from './domain.js';

export function createAuthActions({ db, setSesionId, SES_KEY, patch, push, drop, ok, fail, logout }) {
  const login = (email, password) => {
    const u = db.usuarios.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || u.password !== password) return fail('credenciales');
    if (u.estado === 'por_validar') return fail('Tu cuenta está pendiente de validación por la coordinación.');
    if (u.estado === 'bloqueado') return fail('Tu cuenta está bloqueada. Motivo: ' + (u.motivoBloqueo || 'no indicado') + '.');
    localStorage.setItem(SES_KEY, u.id);
    setSesionId(u.id);
    return ok({ user: u });
  };

  const registerStudent = (f) => {
    const errors = {};
    if (db.usuarios.some((u) => u.email.toLowerCase() === f.email.toLowerCase())) errors.email = 'Este correo ya está registrado.';
    if (db.usuarios.some((u) => u.codigo === f.codigo)) errors.codigo = 'Este código de alumno ya está registrado.';
    if (Object.keys(errors).length) return fail('Datos duplicados', { errors });
    push('usuarios', { id: D.uid('e'), rol: 'estudiante', estado: 'activo', telefono: '', ...f });
    return ok();
  };

  const registerAdvisor = (f) => {
    if (db.usuarios.some((u) => u.email.toLowerCase() === f.email.toLowerCase())) {
      return fail('Datos duplicados', { errors: { email: 'Este correo ya está registrado.' } });
    }
    push('usuarios', {
      id: D.uid('a'), rol: 'asesor', estado: 'por_validar', titulo: TITULOS[f.grado],
      lineas: [], cupoMax: 0, ocupadosBase: 0, experiencia: '', asesorados: 0, concluidos: 0,
      jurados: 0, juradosBase: 0, tiempoRevision: 0, conflictos: {}, telefono: '', solicitadoEl: HOY, ...f,
    });
    return ok();
  };

  const updateUser = (id, p) => patch('usuarios', id, p);

  const changePassword = (id, actual, nueva) => {
    const u = D.byId(db.usuarios, id);
    if (u.password !== actual) return fail('La contraseña actual es incorrecta.');
    patch('usuarios', id, { password: nueva });
    return ok();
  };

  const resetPassword = (email, nueva) => {
    const u = db.usuarios.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (u) patch('usuarios', u.id, { password: nueva });
    return ok();
  };

  const blockUser = (id, motivo) => patch('usuarios', id, { estado: 'bloqueado', motivoBloqueo: motivo });
  const unblockUser = (id) => patch('usuarios', id, { estado: 'activo', motivoBloqueo: '' });
  const validateAdvisor = (id, cupoMax) => patch('usuarios', id, { estado: 'activo', cupoMax });
  const rejectAdvisor = (id) => drop('usuarios', id);
  const setCupoMax = (id, n) => patch('usuarios', id, { cupoMax: n });

  const createCoordinator = (f) => {
    if (db.usuarios.some((u) => u.email.toLowerCase() === f.email.toLowerCase())) return fail('Este correo ya está registrado.');
    push('usuarios', { id: D.uid('ad'), rol: 'admin', estado: 'activo', password: 'Invitado1', departamento: 'Coordinación TFC', telefono: '', ...f });
    return ok();
  };

  return {
    login, logout, registerStudent, registerAdvisor, updateUser, changePassword, resetPassword,
    blockUser, unblockUser, validateAdvisor, rejectAdvisor, setCupoMax, createCoordinator,
  };
}