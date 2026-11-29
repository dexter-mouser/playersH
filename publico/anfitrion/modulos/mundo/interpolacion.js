// Suaviza el movimiento: dibuja un poco en el pasado, entre los dos estados recibidos que lo rodean

// ajustes: { retrasoMs, maximoEstados } de la configuración del anfitrión
export function crearInterpolador({ retrasoMs, maximoEstados }) {
  const estados = [];

  function agregar(jugadores) {
    estados.push({ recibido: performance.now(), jugadores: new Map(jugadores.map((jugador) => [jugador.id, jugador])) });
    if (estados.length > maximoEstados) estados.shift();
  }

  // Devuelve [{ id, x, y, z, accion, corriendo, rueda, burbuja }] para el instante actual
  function posiciones(ahora) {
    if (estados.length === 0) return [];
    const objetivo = ahora - retrasoMs;

    const indice = estados.findIndex((estado) => estado.recibido > objetivo);
    if (indice === -1) return [...estados.at(-1).jugadores.values()].map(normalizar);
    if (indice === 0) return [...estados[0].jugadores.values()].map(normalizar);

    const anterior = estados[indice - 1];
    const siguiente = estados[indice];
    const duracion = siguiente.recibido - anterior.recibido;
    const progreso = duracion > 0 ? (objetivo - anterior.recibido) / duracion : 1;

    return [...siguiente.jugadores.values()].map((jugador) => {
      const previo = anterior.jugadores.get(jugador.id);
      if (!previo) return normalizar(jugador);
      const zPrevia = previo.z ?? 0;
      return {
        ...normalizar(jugador),
        x: previo.x + (jugador.x - previo.x) * progreso,
        y: previo.y + (jugador.y - previo.y) * progreso,
        z: zPrevia + ((jugador.z ?? 0) - zPrevia) * progreso,
      };
    });
  }

  return { agregar, posiciones };
}

// Campos ausentes: en el suelo, sin acción, sin correr, sin rueda y sin burbuja
function normalizar(jugador) {
  return { ...jugador, z: jugador.z ?? 0, accion: jugador.accion ?? null, corriendo: jugador.corriendo ?? false, rueda: jugador.rueda ?? null, burbuja: jugador.burbuja ?? null };
}
