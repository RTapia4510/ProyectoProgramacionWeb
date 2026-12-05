import { apiRequest } from '../context/AppContext.jsx';

export function createAuthActions({ reloadDb, setSesionId, SES_KEY, ok, fail }) {
  const login = async (email, password) => {
    const res = await apiRequest('/auth/login', 'POST', { email, password });
    if (!res.ok) return fail(res.error);
    const u = res.data.user;
    localStorage.setItem(SES_KEY, u.id);
    setSesionId(u.id);
    await reloadDb();
    return ok({ user: u });
  };

  const registerStudent = async (f) => {
    const res = await apiRequest('/auth/register/estudiante', 'POST', f);
    if (!res.ok) return fail(res.error, { errors: res.errors || {} });
    await reloadDb();
    return ok();
  };

  const registerAdvisor = async (f) => {
    const res = await apiRequest('/auth/register/asesor', 'POST', f);
    if (!res.ok) return fail(res.error, { errors: res.errors || {} });
    await reloadDb();
    return ok();
  };

  const updateUser = async (id, p) => {
    const res = await apiRequest(`/usuarios/${id}`, 'PUT', p);
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  const changePassword = async (id, actual, nueva) => {
    const res = await apiRequest(`/usuarios/${id}/password`, 'PATCH', { actual, nueva });
    if (!res.ok) return fail(res.error);
    return ok();
  };

  const resetPassword = async (email, nueva) => {
    const res = await apiRequest('/auth/recover', 'POST', { email, nueva });
    if (!res.ok) return fail(res.error);
    return ok();
  };

  const blockUser = (id, motivo) => updateUser(id, { estado: 'bloqueado', motivoBloqueo: motivo });
  const unblockUser = (id) => updateUser(id, { estado: 'activo', motivoBloqueo: '' });
  const validateAdvisor = (id, cupoMax) => updateUser(id, { estado: 'activo', cupoMax });
  const rejectAdvisor = async (id) => {
    const res = await apiRequest(`/usuarios/${id}`, 'DELETE');
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };
  const setCupoMax = (id, n) => updateUser(id, { cupoMax: n });

  const createCoordinator = async (f) => {
    const res = await apiRequest('/auth/register/admin', 'POST', f);
    if (!res.ok) return fail(res.error);
    await reloadDb();
    return ok();
  };

  return {
    login,
    registerStudent,
    registerAdvisor,
    updateUser,
    changePassword,
    resetPassword,
    blockUser,
    unblockUser,
    validateAdvisor,
    rejectAdvisor,
    setCupoMax,
    createCoordinator,
  };
}