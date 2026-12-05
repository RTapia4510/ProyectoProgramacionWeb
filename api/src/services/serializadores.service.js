// Convierte lo que devuelven los repositorios (instancias de Sequelize) en el JSON que consume el frontend.
const fila = (x) => (x && typeof x.toJSON === 'function' ? x.toJSON() : x);
const porCreacion = (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0);

// Combina los datos comunes de Usuario con el perfil específico de Asesor.
export const combinarAsesor = (dato) => {
  const usuario = fila(dato);

  if (!usuario) return usuario;

  const perfil = fila(usuario.asesor) || {};

  const {
    asesor,
    password,
    createdAt,
    updatedAt,
    ...datosUsuario
  } = usuario;

  const {
    idUsuario,
    password: passwordAsesor,
    createdAt: perfilCreatedAt,
    updatedAt: perfilUpdatedAt,
    ...datosAsesor
  } = perfil;

  const combinado = {
    ...datosUsuario,
    ...datosAsesor
  };

  return {
    ...combinado,

    id: datosUsuario.id,

    lineas: Array.isArray(combinado.lineas)
      ? combinado.lineas
      : [],

    experiencia: combinado.experiencia || '',

    cupoMax: Number.isFinite(Number(combinado.cupoMax))
      ? Number(combinado.cupoMax)
      : 0,

    ocupadosBase: Number(combinado.ocupadosBase) || 0,

    juradosBase: Number(combinado.juradosBase) || 0
  };
};

export const usuarioCompleto = (u) => {
  const { password, createdAt, updatedAt, ...resto } = fila(u); // eslint-disable-line no-unused-vars
  return resto;
};

// Estudiante visto por otros usuarios: solo datos académicos básicos.
export const estudianteBasico = (u) => ({
  id: u.id, rol: u.rol, estado: u.estado, nombres: u.nombres, apellidos: u.apellidos, email: u.email, codigo: u.codigo, carrera: u.carrera, ciclo: u.ciclo,
});

// Asesor visto por visitantes y estudiantes (sin conflictos internos ni datos de contacto salvo sesión iniciada).
export const asesorPublico = (dato, autenticado) => {
  const a = combinarAsesor(dato);

  return {
    id: a.id,
    rol: a.rol,
    estado: a.estado,
    titulo: a.titulo,
    nombres: a.nombres,
    apellidos: a.apellidos,
    departamento: a.departamento,
    grado: a.grado,
    lineas: a.lineas,
    experiencia: a.experiencia,
    cupoMax: a.cupoMax,
    tiempoRevision: a.tiempoRevision,
    asesorados: a.asesorados,
    concluidos: a.concluidos,
    jurados: a.jurados,
    cupo: a.cupo,
    juradosCiclo: a.juradosCiclo,

    ...(autenticado ? { email: a.email } : {})
  };
};

export const trabajo = (t) => ({
  id: t.id, codigo: t.codigo, titulo: t.titulo, linea: t.linea, carrera: t.carrera, estado: t.estado, resumen: t.resumen, objetivos: t.objetivos,
  palabras: t.palabras, registrado: t.registrado, motivoEstado: t.motivoEstado, cerradoEn: t.cerradoEn, historialAsesoria: t.historialAsesoria,
  responsableId: t.responsableId, asesorId: t.asesorId, integrantes: t.idsIntegrantes(),
});

export const solicitud = (s) => ({
  id: s.id, trabajoId: s.trabajoId, asesorId: s.asesorId, mensaje: s.mensaje, estado: s.estado, fecha: s.fecha, fechaResolucion: s.fechaResolucion, motivo: s.motivo,
});

export const entregable = (e) => ({
  id: e.id, trabajoId: e.trabajoId, orden: e.orden, nombre: e.nombre, descripcion: e.descripcion, fechaLimite: e.fechaLimite, peso: e.peso, obligatorio: e.obligatorio,
});

export const avance = (a) => ({
  id: a.id, entregableId: a.entregableId, version: a.version, enlace: a.enlace, descripcion: a.descripcion, fechaEntrega: a.fechaEntrega,
  estado: a.estado, retraso: a.retraso, fechaRevision: a.fechaRevision,
  comentarios: [...(a.comentarios || [])].sort(porCreacion).map((c) => ({ id: c.id, autorId: c.autorId, rol: c.rol, texto: c.texto, fecha: c.fecha })),
});

export const sustentacion = (s) => ({
  id: s.id, trabajoId: s.trabajoId, fecha: s.fecha, hora: s.hora, sala: s.sala, modalidad: s.modalidad, estado: s.estado,
  jurado: s.idsJurado(), presidenteId: s.presidenteId, programadaEl: s.programadaEl, acta: s.acta, actaBorrador: s.actaBorrador,
});

export const invitacion = (i) => ({ id: i.id, token: i.token, nombres: i.nombres, apellidos: i.apellidos, email: i.email, estado: i.estado, fecha: i.fecha });
