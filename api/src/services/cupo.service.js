// Cupo de asesoría y carga de jurados, calculados a partir de los trabajos y sustentaciones registrados.
import trabajoRepo from '../repositories/trabajo.repository.js';
import sustentacionRepo from '../repositories/sustentacion.repository.js';
import usuarioRepo from '../repositories/usuario.repository.js';

import { calcularCupo } from './dominio.service.js';
import { combinarAsesor } from './serializadores.service.js';
import { requerir } from '../utils/baseDatos.js';

// Calcula el cupo disponible de un asesor.
export const cupoDeAsesor = async (asesor) => {
  const base = requerir(asesor);

  // Si no tenemos el perfil específico, lo recuperamos desde la base de datos.
  const dato = base.asesor || base.cupoMax !== undefined
    ? base
    : requerir(await usuarioRepo.findAsesorById(base.id));

  const completo = combinarAsesor(dato);

  const cargo = requerir(
    await trabajoRepo.countACargo(completo.id)
  );

  return calcularCupo(completo, cargo);
};

// Agrega cupo y juradosCiclo a cada asesor.
export const decorarAsesores = async (asesores) => {
  const filas = requerir(asesores);

  if (!filas.length) return [];

  // Consultas únicas para toda la lista.
  const cargas = requerir(
    await trabajoRepo.countByAsesor()
  );

  const jurados = requerir(
    await sustentacionRepo.countJuradoPorUsuario()
  );

  return filas.map((filaAsesor) => {
    // Combina los datos de Usuario y Asesor.
    const asesor = combinarAsesor(filaAsesor);

    const cargo = Number(cargas[asesor.id]) || 0;

    const juradosBase = Number(asesor.juradosBase) || 0;
    const juradosRegistrados = Number(jurados[asesor.id]) || 0;

    return {
      ...asesor,

      cupo: calcularCupo(asesor, cargo),

      juradosCiclo: juradosBase + juradosRegistrados
    };
  });
};