// Reglas de dominio puras (sin acceso a datos): estado de entregables, avance del trabajo y cupo del asesor.
import { diferenciaDias } from '../utils/fechas.js';

export const hayAprobado = (avances) => avances.some((a) => a.estado === 'aprobado');

// `todos` = [{ entregable, avances }] del mismo trabajo.
export function infoEntregable({ entregable, avances }, todos, hoyIso) {
  const ultimo = avances[avances.length - 1];
  let estado = 'pendiente';
  if (ultimo) estado = ultimo.estado === 'aprobado' ? 'aprobado' : ultimo.estado === 'observado' ? 'observado' : ultimo.retraso ? 'retraso' : 'entregado';
  else if (entregable.fechaLimite < hoyIso) estado = 'vencido';
  const esUltimo = entregable.orden === Math.max(...todos.map((x) => x.entregable.orden));
  // El último entregable (informe final) se habilita cuando todos los demás obligatorios están aprobados.
  const bloqueado = esUltimo && todos.length > 1 && !ultimo
    && todos.some((x) => x.entregable.id !== entregable.id && x.entregable.obligatorio && !hayAprobado(x.avances));
  return {
    estado, ultimo, versiones: avances.length, bloqueado,
    diasRetraso: estado === 'vencido' ? diferenciaDias(hoyIso, entregable.fechaLimite) : 0,
    puedeRegistrar: !bloqueado && (!ultimo || ultimo.estado === 'observado'),
  };
}

export function avanceDelTrabajo(todos) {
  const obligatorios = todos.filter((x) => x.entregable.obligatorio);
  const total = obligatorios.reduce((s, x) => s + x.entregable.peso, 0);
  if (!total) return 0;
  return Math.round((obligatorios.filter((x) => hayAprobado(x.avances)).reduce((s, x) => s + x.entregable.peso, 0) * 100) / total);
}

export const calcularCupo = (asesor, cargo) => {
  const ocupados = (asesor.ocupadosBase || 0) + cargo;
  return { max: asesor.cupoMax, cargo, ocupados, disponible: Math.max(0, asesor.cupoMax - ocupados) };
};

export const notaFinal = (notas, criterios) =>
  Math.round(criterios.reduce((s, c) => s + (Number(notas[c.id]) || 0) * c.peso, 0) / 100);
