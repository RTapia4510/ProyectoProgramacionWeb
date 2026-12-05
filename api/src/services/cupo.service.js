// Cupo de asesoría y carga de jurados, calculados a partir de los trabajos y sustentaciones registrados.
import trabajoRepo from '../repositories/trabajo.repository.js';
import sustentacionRepo from '../repositories/sustentacion.repository.js';
import { calcularCupo } from './dominio.service.js';
import { requerir } from '../utils/baseDatos.js';

export const cupoDeAsesor = async (asesor) => calcularCupo(asesor, requerir(await trabajoRepo.countACargo(asesor.id)));

// Agrega `cupo` y `juradosCiclo` a cada asesor (consulta única para toda la lista). Devuelve objetos JSON listos para serializar.
export const decorarAsesores = async (asesores) => {
  if (!asesores.length) return [];

  const cargas = requerir(await trabajoRepo.countByAsesor());
  const jurados = requerir(await sustentacionRepo.countJuradoPorUsuario());

  return asesores.map((a) => {
    const usuario = a.toJSON();

    return {
      ...usuario,
      ...usuario.asesor,
      cupo: calcularCupo(usuario.asesor, cargas[a.id] || 0),
      juradosCiclo: (usuario.asesor.juradosBase || 0) + (jurados[a.id] || 0)
    };
  });
};
