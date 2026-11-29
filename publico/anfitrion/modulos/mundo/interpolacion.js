// Suaviza el movimiento: dibuja un poco en el pasado, entre los dos estados recibidos que lo rodean
const RETRASO_MS = 100;
const MAXIMO_ESTADOS = 30;

export function crearInterpolador() {
  const estados = [];

  function agregar(jugadores) {
    estados.push({ recibido: performance.now(), jugadores: new Map(jugadores.map((jugador) => [jugador.id, jugador])) });
    if (estados.length > MAXIMO_ESTADOS) estados.shift();
  }

  // Devuelve [{ id, x, y, a, b }] para el instante actual
  function posiciones(ahora) {
    if (estados.length === 0) return [];
    const objetivo = ahora - RETRASO_MS;

    let indice = estados.findIndex((estado) => estado.recibido > objetivo);
    if (indice === -1) return [...estados.at(-1).jugadores.values()];
    if (indice === 0) return [...estados[0].jugadores.values()];

    const anterior = estados[indice - 1];
    const siguiente = estados[indice];
    const progreso = (objetivo - anterior.recibido) / (siguiente.recibido - anterior.recibido);

    return [...siguiente.jugadores.values()].map((jugador) => {
      const previo = anterior.jugadores.get(jugador.id);
      if (!previo) return jugador;
      return {
        ...jugador,
        x: previo.x + (jugador.x - previo.x) * progreso,
        y: previo.y + (jugador.y - previo.y) * progreso,
      };
    });
  }

  return { agregar, posiciones };
}
