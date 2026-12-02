// Catálogos y reglas de negocio configurables del sistema (espejo de los catálogos del frontend).
export const LINEAS = ['Ciencia de datos aplicada', 'Gestión de operaciones', 'Automatización y control', 'Innovación educativa', 'Sostenibilidad urbana', 'Ingeniería de software'];
export const DEPARTAMENTOS = ['Ingeniería de Sistemas', 'Ingeniería Industrial', 'Ingeniería Civil', 'Estudios Generales'];
export const CARRERAS = ['Ingeniería de Sistemas', 'Ingeniería Industrial', 'Ingeniería Civil'];
export const CICLOS = ['Séptimo', 'Octavo', 'Noveno', 'Décimo'];
export const GRADOS = ['Ingeniero', 'Magíster', 'Doctor'];
export const TITULOS = { Ingeniero: 'Ing.', 'Magíster': 'Mg.', Doctor: 'Dr.' };
export const SALAS = ['A-402', 'A-403', 'B-201', 'B-205'];
export const HORAS = ['08:00', '09:00', '10:00', '11:00', '15:00', '16:00'];
export const MODALIDADES = ['Presencial', 'Virtual', 'Híbrida'];
export const RESULTADOS_ACTA = ['Aprobado', 'Aprobado con observaciones', 'Desaprobado'];
export const SEMESTRE = { ini: '2026-08-10', fin: '2026-12-19' };
export const VENTANA_SUSTENTACION = { ini: '2026-12-07', fin: '2026-12-19' };
export const FECHAS_PLANTILLA = ['2026-09-18', '2026-10-02', '2026-10-23', '2026-11-13', '2026-11-27'];
export const PLANTILLA = [
  { nombre: 'Plan de investigación', peso: 15, descripcion: 'Alcance, justificación y cronograma del trabajo.' },
  { nombre: 'Marco teórico', peso: 20, descripcion: 'Revisión de literatura y fundamentos conceptuales.' },
  { nombre: 'Diseño metodológico', peso: 20, descripcion: 'Método, muestra, técnicas e instrumentos.' },
  { nombre: 'Resultados preliminares', peso: 20, descripcion: 'Primeros resultados y análisis.' },
  { nombre: 'Informe final', peso: 25, descripcion: 'Documento completo del trabajo de fin de carrera.' },
];
export const CRITERIOS = [
  { id: 'rigor', nombre: 'Rigor metodológico', peso: 30 },
  { id: 'resultados', nombre: 'Resultados y análisis', peso: 30 },
  { id: 'informe', nombre: 'Calidad del informe', peso: 20 },
  { id: 'exposicion', nombre: 'Exposición y defensa', peso: 20 },
];
export const LIMITES = {
  equipoMaximo: 3, cupoMaximoPermitido: 10, maximoLineas: 3, intentosLogin: 5, bloqueoLoginMinutos: 15,
  tokenHoras: 8, recuperacionMinutos: 60,
};
export const ESTADOS_VIGENTES = ['propuesta', 'en_desarrollo'];
