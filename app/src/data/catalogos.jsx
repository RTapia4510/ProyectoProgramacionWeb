// Catálogos y constantes de la interfaz (la data de ejemplo vive ahora en la API: tfc-api/src/seeders).
export const LINEAS = ['Ciencia de datos aplicada', 'Gestión de operaciones', 'Automatización y control', 'Innovación educativa', 'Sostenibilidad urbana', 'Ingeniería de software'];
export const DEPARTAMENTOS = ['Ingeniería de Sistemas', 'Ingeniería Industrial', 'Ingeniería Civil', 'Estudios Generales'];
export const CARRERAS = ['Ingeniería de Sistemas', 'Ingeniería Industrial', 'Ingeniería Civil'];
export const CICLOS = ['Séptimo', 'Octavo', 'Noveno', 'Décimo'];
export const GRADOS = ['Ingeniero', 'Magíster', 'Doctor'];
export const TITULOS = { Ingeniero: 'Ing.', 'Magíster': 'Mg.', Doctor: 'Dr.' };
export const SALAS = ['A-402', 'A-403', 'B-201', 'B-205'];
export const SALA_LABEL = { 'A-402': 'A-402 · pabellón A · 30 asientos', 'A-403': 'A-403 · pabellón A · 24 asientos', 'B-201': 'B-201 · pabellón B · 40 asientos', 'B-205': 'B-205 · pabellón B · 20 asientos' };
export const HORAS = ['08:00', '09:00', '10:00', '11:00', '15:00', '16:00'];
export const MODALIDADES = ['Presencial', 'Virtual', 'Híbrida'];
export const SEMESTRE = { ini: '2026-08-10', fin: '2026-12-19' };
export const VENTANA_SUST = { ini: '2026-12-07', fin: '2026-12-19' };
export const ETAPAS = [
  { n: 1, nombre: 'Registro de propuestas', ini: '2026-08-10', fin: '2026-08-28' },
  { n: 2, nombre: 'Asignación de asesores', ini: '2026-08-31', fin: '2026-09-11' },
  { n: 3, nombre: 'Desarrollo y entregables', ini: '2026-09-14', fin: '2026-11-20' },
  { n: 4, nombre: 'Informe final', ini: '2026-11-23', fin: '2026-12-04' },
  { n: 5, nombre: 'Sustentaciones', ini: '2026-12-07', fin: '2026-12-19' },
];
export const PLANTILLA = [
  { nombre: 'Plan de investigación', peso: 15, descripcion: 'Alcance, justificación y cronograma del trabajo.' },
  { nombre: 'Marco teórico', peso: 20, descripcion: 'Revisión de literatura y fundamentos conceptuales.' },
  { nombre: 'Diseño metodológico', peso: 20, descripcion: 'Método, muestra, técnicas e instrumentos.' },
  { nombre: 'Resultados preliminares', peso: 20, descripcion: 'Primeros resultados y análisis.' },
  { nombre: 'Informe final', peso: 25, descripcion: 'Documento completo del trabajo de fin de carrera.' },
];
export const FECHAS_PLANTILLA = ['2026-09-18', '2026-10-02', '2026-10-23', '2026-11-13', '2026-11-27'];
export const CRITERIOS = [
  { id: 'rigor', nombre: 'Rigor metodológico', peso: 30 },
  { id: 'resultados', nombre: 'Resultados y análisis', peso: 30 },
  { id: 'informe', nombre: 'Calidad del informe', peso: 20 },
  { id: 'exposicion', nombre: 'Exposición y defensa', peso: 20 },
];
export const REQ_ADMIN = { nombre: 'Entrega de informe impreso', fecha: '2026-09-18', descripcion: 'Requisito administrativo de la oficina TFC · no tiene peso' };
