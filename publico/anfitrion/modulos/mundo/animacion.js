// Animación de cada jugador: cuál toca según su estado y desde cuándo dura

// Prioridad: herido > empujar > saltar (en el aire) > bailar > correr > andar > quieto
export function elegirAnimacion({ accion, enAire, corriendo, moviendose }) {
  if (accion === 'herido') return 'herido';
  if (accion === 'empujar') return 'empujar';
  if (enAire) return 'saltar';
  if (accion === 'bailar') return 'bailar';
  if (moviendose) return corriendo ? 'correr' : 'andar';
  return 'quieto';
}

export function crearSeguidorAnimacion() {
  const actuales = new Map(); // id -> { animacion, inicio }

  // Devuelve { animacion, tiempo }: tiempo son los segundos desde que empezó la animación actual
  function actualizar(id, animacion, segundos) {
    const previa = actuales.get(id);
    const inicio = previa?.animacion === animacion ? previa.inicio : segundos;
    actuales.set(id, { animacion, inicio });
    return { animacion, tiempo: segundos - inicio };
  }

  function olvidarAusentes(ids) {
    actuales.forEach((_, id) => {
      if (!ids.has(id)) actuales.delete(id);
    });
  }

  return { actualizar, olvidarAusentes };
}
